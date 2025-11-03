/**
 * JIRA Ticket Fetcher Script
 *
 * This script fetches complete bug information from JIRA tickets
 * using the LangChain JIRA document loader.
 *
 * Usage:
 *   ts-node scripts/fetch-jira-ticket.ts <TICKET_ID>
 *
 * Environment Variables Required:
 *   JIRA_HOST - JIRA host URL (e.g., presidio-ppe.atlassian.net)
 *   JIRA_USERNAME - JIRA username/email
 *   JIRA_API_TOKEN - JIRA API token or Personal Access Token
 *
 * Example:
 *   export JIRA_HOST="presidio-ppe.atlassian.net"
 *   export JIRA_USERNAME="your-email@example.com"
 *   export JIRA_API_TOKEN="your-api-token"
 *   ts-node scripts/fetch-jira-ticket.ts BBT-1
 */

import * as fs from "fs"
import * as https from "https"
import * as path from "path"

interface JiraConfig {
	host: string
	username?: string
	apiToken?: string
	personalAccessToken?: string
}

interface JiraIssueDetails {
	key: string
	summary: string
	description: string
	issueType: string
	status: string
	priority: string
	reporter?: string
	assignee?: string
	created: string
	updated: string
	labels: string[]
	components: any[]
	affectedVersions?: any[]
	fixVersions?: any[]
	environment?: string
	attachments?: any[]
	comments?: any[]
	customFields?: any
	// Bug-specific fields
	reproductionSteps?: string
	expectedBehavior?: string
	actualBehavior?: string
}

/**
 * Validate required environment variables
 */
function validateConfig(): JiraConfig {
	const host = process.env.JIRA_HOST
	const username = process.env.JIRA_USERNAME
	const apiToken = process.env.JIRA_API_TOKEN
	const personalAccessToken = process.env.JIRA_PERSONAL_ACCESS_TOKEN

	if (!host) {
		throw new Error("JIRA_HOST environment variable is required")
	}

	if (!apiToken && !personalAccessToken) {
		throw new Error("Either JIRA_API_TOKEN or JIRA_PERSONAL_ACCESS_TOKEN is required")
	}

	return {
		host,
		username,
		apiToken,
		personalAccessToken,
	}
}

/**
 * Fetch a single JIRA issue using REST API
 */
async function fetchJiraIssue(issueKey: string, config: JiraConfig): Promise<any> {
	return new Promise((resolve, reject) => {
		const apiUrl = `/rest/api/3/issue/${issueKey}`

		// Build authorization header
		let authHeader: string
		if (config.personalAccessToken) {
			authHeader = `Bearer ${config.personalAccessToken}`
		} else if (config.username && config.apiToken) {
			const auth = Buffer.from(`${config.username}:${config.apiToken}`).toString("base64")
			authHeader = `Basic ${auth}`
		} else {
			reject(new Error("Invalid authentication configuration"))
			return
		}

		const options = {
			hostname: config.host,
			path: apiUrl,
			method: "GET",
			headers: {
				Authorization: authHeader,
				Accept: "application/json",
				"Content-Type": "application/json",
			},
		}

		console.log(`Fetching JIRA ticket ${issueKey} from ${config.host}...`)

		const req = https.request(options, (res) => {
			let data = ""

			res.on("data", (chunk) => {
				data += chunk
			})

			res.on("end", () => {
				if (res.statusCode === 200) {
					try {
						const issue = JSON.parse(data)
						resolve(issue)
					} catch (error) {
						reject(new Error(`Failed to parse JSON response: ${error}`))
					}
				} else {
					reject(new Error(`HTTP ${res.statusCode}: ${data}`))
				}
			})
		})

		req.on("error", (error) => {
			reject(error)
		})

		req.end()
	})
}

/**
 * Fetch issue comments
 */
async function fetchIssueComments(issueKey: string, config: JiraConfig): Promise<any> {
	return new Promise((resolve, reject) => {
		const apiUrl = `/rest/api/3/issue/${issueKey}/comment`

		let authHeader: string
		if (config.personalAccessToken) {
			authHeader = `Bearer ${config.personalAccessToken}`
		} else if (config.username && config.apiToken) {
			const auth = Buffer.from(`${config.username}:${config.apiToken}`).toString("base64")
			authHeader = `Basic ${auth}`
		} else {
			reject(new Error("Invalid authentication configuration"))
			return
		}

		const options = {
			hostname: config.host,
			path: apiUrl,
			method: "GET",
			headers: {
				Authorization: authHeader,
				Accept: "application/json",
				"Content-Type": "application/json",
			},
		}

		const req = https.request(options, (res) => {
			let data = ""

			res.on("data", (chunk) => {
				data += chunk
			})

			res.on("end", () => {
				if (res.statusCode === 200) {
					try {
						const comments = JSON.parse(data)
						resolve(comments)
					} catch (error) {
						reject(new Error(`Failed to parse JSON response: ${error}`))
					}
				} else {
					resolve({ comments: [] }) // Return empty if comments fail
				}
			})
		})

		req.on("error", (error) => {
			console.warn("Failed to fetch comments:", error)
			resolve({ comments: [] })
		})

		req.end()
	})
}

/**
 * Parse and structure the JIRA issue data
 */
function parseIssueDetails(rawIssue: any, comments: any): JiraIssueDetails {
	const fields = rawIssue.fields || {}

	// Extract description and look for structured bug fields
	const description = fields.description?.content
		? extractTextFromADF(fields.description)
		: fields.description || "No description available"

	// Try to parse structured bug information from description or custom fields
	const structuredInfo = extractBugInformation(description, fields)

	return {
		key: rawIssue.key,
		summary: fields.summary || "No summary",
		description: description,
		issueType: fields.issuetype?.name || "Unknown",
		status: fields.status?.name || "Unknown",
		priority: fields.priority?.name || "Unknown",
		reporter: fields.reporter?.displayName || fields.reporter?.emailAddress,
		assignee: fields.assignee?.displayName || fields.assignee?.emailAddress,
		created: fields.created,
		updated: fields.updated,
		labels: fields.labels || [],
		components: fields.components || [],
		affectedVersions: fields.versions || [],
		fixVersions: fields.fixVersions || [],
		environment: fields.environment || "",
		attachments: fields.attachment || [],
		comments: comments.comments || [],
		customFields: extractCustomFields(fields),
		reproductionSteps: structuredInfo.reproductionSteps,
		expectedBehavior: structuredInfo.expectedBehavior,
		actualBehavior: structuredInfo.actualBehavior,
	}
}

/**
 * Extract text from Atlassian Document Format (ADF)
 */
function extractTextFromADF(adf: any): string {
	if (typeof adf === "string") {
		return adf
	}

	if (!adf || !adf.content) {
		return ""
	}

	let text = ""

	function traverse(node: any): void {
		if (node.type === "text") {
			text += node.text
		}

		if (node.type === "paragraph" || node.type === "heading") {
			if (text && !text.endsWith("\n")) {
				text += "\n"
			}
		}

		if (node.content && Array.isArray(node.content)) {
			node.content.forEach(traverse)
		}

		if (node.type === "paragraph" || node.type === "heading") {
			text += "\n"
		}
	}

	adf.content.forEach(traverse)
	return text.trim()
}

/**
 * Extract structured bug information from description
 */
function extractBugInformation(
	description: string,
	fields: any,
): {
	reproductionSteps?: string
	expectedBehavior?: string
	actualBehavior?: string
} {
	const result: any = {}

	// Common patterns for bug reports
	const patterns = {
		reproductionSteps: [
			/steps to reproduce:?\s*\n([\s\S]*?)(?=\n\n|\n[A-Z][a-z]+ [A-Z]|$)/i,
			/reproduction steps?:?\s*\n([\s\S]*?)(?=\n\n|\n[A-Z][a-z]+ [A-Z]|$)/i,
			/how to reproduce:?\s*\n([\s\S]*?)(?=\n\n|\n[A-Z][a-z]+ [A-Z]|$)/i,
		],
		expectedBehavior: [
			/expected (?:behavior|result):?\s*\n([\s\S]*?)(?=\n\n|\n[A-Z][a-z]+ [A-Z]|$)/i,
			/expected:?\s*\n([\s\S]*?)(?=\n\n|\n[A-Z][a-z]+ [A-Z]|$)/i,
		],
		actualBehavior: [
			/actual (?:behavior|result):?\s*\n([\s\S]*?)(?=\n\n|\n[A-Z][a-z]+ [A-Z]|$)/i,
			/actual:?\s*\n([\s\S]*?)(?=\n\n|\n[A-Z][a-z]+ [A-Z]|$)/i,
			/observed:?\s*\n([\s\S]*?)(?=\n\n|\n[A-Z][a-z]+ [A-Z]|$)/i,
		],
	}

	// Try to match patterns in description
	for (const [key, regexList] of Object.entries(patterns)) {
		for (const regex of regexList) {
			const match = description.match(regex)
			if (match && match[1]) {
				result[key] = match[1].trim()
				break
			}
		}
	}

	// Check custom fields as well
	for (const [fieldKey, fieldValue] of Object.entries(fields)) {
		const lowerKey = fieldKey.toLowerCase()
		if (lowerKey.includes("reproduction") || lowerKey.includes("steps")) {
			if (!result.reproductionSteps && fieldValue) {
				result.reproductionSteps = typeof fieldValue === "string" ? fieldValue : extractTextFromADF(fieldValue)
			}
		}
		if (lowerKey.includes("expected")) {
			if (!result.expectedBehavior && fieldValue) {
				result.expectedBehavior = typeof fieldValue === "string" ? fieldValue : extractTextFromADF(fieldValue)
			}
		}
		if (lowerKey.includes("actual")) {
			if (!result.actualBehavior && fieldValue) {
				result.actualBehavior = typeof fieldValue === "string" ? fieldValue : extractTextFromADF(fieldValue)
			}
		}
	}

	return result
}

/**
 * Extract custom fields from JIRA issue
 */
function extractCustomFields(fields: any): any {
	const customFields: any = {}

	for (const [key, value] of Object.entries(fields)) {
		if (key.startsWith("customfield_")) {
			customFields[key] = value
		}
	}

	return customFields
}

/**
 * Save issue details to a JSON file
 */
function saveIssueToFile(issue: JiraIssueDetails, outputDir: string): void {
	const filename = `${issue.key.replace("/", "-")}_bug_details.json`
	const filepath = path.join(outputDir, filename)

	fs.writeFileSync(filepath, JSON.stringify(issue, null, 2), "utf-8")
	console.log(`\n✓ Bug details saved to: ${filepath}`)
}

/**
 * Save issue details to a Markdown file for easy reading
 */
function saveIssueToMarkdown(issue: JiraIssueDetails, outputDir: string): void {
	const filename = `${issue.key.replace("/", "-")}_bug_details.md`
	const filepath = path.join(outputDir, filename)

	let markdown = `# ${issue.key}: ${issue.summary}\n\n`
	markdown += `**Issue Type:** ${issue.issueType}\n`
	markdown += `**Status:** ${issue.status}\n`
	markdown += `**Priority:** ${issue.priority}\n`
	markdown += `**Reporter:** ${issue.reporter || "Unknown"}\n`
	markdown += `**Assignee:** ${issue.assignee || "Unassigned"}\n`
	markdown += `**Created:** ${issue.created}\n`
	markdown += `**Updated:** ${issue.updated}\n\n`

	if (issue.labels && issue.labels.length > 0) {
		markdown += `**Labels:** ${issue.labels.join(", ")}\n\n`
	}

	if (issue.components && issue.components.length > 0) {
		markdown += `**Components:** ${issue.components.map((c: any) => c.name).join(", ")}\n\n`
	}

	markdown += `## Description\n\n${issue.description}\n\n`

	if (issue.reproductionSteps) {
		markdown += `## Steps to Reproduce\n\n${issue.reproductionSteps}\n\n`
	}

	if (issue.expectedBehavior) {
		markdown += `## Expected Behavior\n\n${issue.expectedBehavior}\n\n`
	}

	if (issue.actualBehavior) {
		markdown += `## Actual Behavior\n\n${issue.actualBehavior}\n\n`
	}

	if (issue.environment) {
		markdown += `## Environment\n\n${issue.environment}\n\n`
	}

	if (issue.attachments && issue.attachments.length > 0) {
		markdown += `## Attachments\n\n`
		issue.attachments.forEach((att: any) => {
			markdown += `- [${att.filename}](${att.content}) (${att.size} bytes)\n`
		})
		markdown += `\n`
	}

	if (issue.comments && issue.comments.length > 0) {
		markdown += `## Comments\n\n`
		issue.comments.forEach((comment: any) => {
			const author = comment.author?.displayName || "Unknown"
			const created = comment.created || ""
			const body = extractTextFromADF(comment.body)
			markdown += `### ${author} - ${created}\n\n${body}\n\n`
		})
	}

	if (issue.affectedVersions && issue.affectedVersions.length > 0) {
		markdown += `## Affected Versions\n\n`
		issue.affectedVersions.forEach((v: any) => {
			markdown += `- ${v.name}\n`
		})
		markdown += `\n`
	}

	if (issue.fixVersions && issue.fixVersions.length > 0) {
		markdown += `## Fix Versions\n\n`
		issue.fixVersions.forEach((v: any) => {
			markdown += `- ${v.name}\n`
		})
		markdown += `\n`
	}

	fs.writeFileSync(filepath, markdown, "utf-8")
	console.log(`✓ Bug details saved to: ${filepath}`)
}

/**
 * Main execution function
 */
async function main() {
	try {
		// Get ticket ID from command line arguments
		const ticketId = process.argv[2]

		if (!ticketId) {
			console.error("Error: Please provide a JIRA ticket ID")
			console.error("Usage: ts-node scripts/fetch-jira-ticket.ts <TICKET_ID>")
			console.error("Example: ts-node scripts/fetch-jira-ticket.ts BBT-1")
			process.exit(1)
		}

		// Validate configuration
		const config = validateConfig()
		console.log(`Connecting to JIRA: ${config.host}`)

		// Fetch the issue
		const rawIssue = await fetchJiraIssue(ticketId, config)
		console.log(`✓ Fetched issue ${ticketId}`)

		// Fetch comments
		const comments = await fetchIssueComments(ticketId, config)
		console.log(`✓ Fetched ${comments.comments?.length || 0} comments`)

		// Parse issue details
		const issueDetails = parseIssueDetails(rawIssue, comments)

		// Create output directory
		const outputDir = path.join(process.cwd(), "jira-data")
		if (!fs.existsSync(outputDir)) {
			fs.mkdirSync(outputDir, { recursive: true })
		}

		// Save to files
		saveIssueToFile(issueDetails, outputDir)
		saveIssueToMarkdown(issueDetails, outputDir)

		// Print summary
		console.log("\n=== JIRA Ticket Summary ===")
		console.log(`Ticket: ${issueDetails.key}`)
		console.log(`Summary: ${issueDetails.summary}`)
		console.log(`Type: ${issueDetails.issueType}`)
		console.log(`Status: ${issueDetails.status}`)
		console.log(`Priority: ${issueDetails.priority}`)
		console.log(`\nFull details saved in the jira-data directory.`)
	} catch (error) {
		console.error("Error fetching JIRA ticket:", error)
		process.exit(1)
	}
}

// Run the script
main()
