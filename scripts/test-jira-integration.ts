/**
 * Test JIRA Integration
 *
 * This script creates sample bug data for testing the analysis workflow
 * without needing actual JIRA access.
 *
 * Usage:
 *   npx ts-node scripts/test-jira-integration.ts
 */

import * as fs from "fs"
import * as path from "path"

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
	reproductionSteps?: string
	expectedBehavior?: string
	actualBehavior?: string
}

/**
 * Create sample bug data
 */
function createSampleBug(): JiraIssueDetails {
	return {
		key: "BBT-1",
		summary: "User authentication fails with special characters in password",
		description: `When users attempt to login with passwords containing special characters like @, #, or $, 
the authentication fails even with correct credentials. This appears to be a URL encoding issue in the 
authentication service.

The issue was discovered during user testing and affects approximately 15% of users who have special 
characters in their passwords. Users are unable to login to the application, resulting in a complete 
inability to access their accounts.`,

		issueType: "Bug",
		status: "Open",
		priority: "High",
		reporter: "John Doe (john.doe@example.com)",
		assignee: "Jane Smith (jane.smith@example.com)",
		created: "2024-01-15T10:30:00.000Z",
		updated: "2024-01-16T14:45:00.000Z",

		labels: ["authentication", "security", "critical", "ui"],

		components: [{ name: "Authentication Service" }, { name: "User Interface" }, { name: "API Gateway" }],

		affectedVersions: [{ name: "3.10.0" }],

		fixVersions: [{ name: "3.10.1" }],

		environment: `Browser: Chrome 120.0.6099.109, Firefox 121.0
Operating System: Windows 11, macOS Sonoma 14.2
Server: Node.js 20.10.0, Express 4.18.2
Database: PostgreSQL 15.1`,

		reproductionSteps: `1. Navigate to the login page (https://app.example.com/login)
2. Enter a username: testuser@example.com
3. Enter a password containing special characters: P@ssw0rd#123
4. Click the "Sign In" button
5. Observe that the login fails with error "Invalid credentials"
6. Verify in server logs that the password was not properly decoded
7. Test with same credentials using API directly - authentication succeeds
8. The issue only occurs through the web UI login form`,

		expectedBehavior: `The authentication should succeed when valid credentials are provided, regardless of 
special characters in the password. The system should:
- Properly encode the password before transmission
- Decode the password correctly on the server side
- Successfully authenticate the user
- Redirect to the user dashboard
- Display a welcome message with the user's name`,

		actualBehavior: `The authentication fails when passwords contain special characters (@, #, $, %, &, etc.).
The system:
- Returns "Invalid credentials" error message
- Logs show the password is corrupted during transmission
- User remains on the login page
- Multiple failed attempts may trigger account lockout
- No helpful error message indicating the specific issue`,

		attachments: [
			{
				filename: "login_error_screenshot.png",
				content: "https://example.com/attachments/12345",
				size: 245678,
			},
			{
				filename: "server_logs.txt",
				content: "https://example.com/attachments/12346",
				size: 15234,
			},
			{
				filename: "network_trace.har",
				content: "https://example.com/attachments/12347",
				size: 892341,
			},
		],

		comments: [
			{
				author: { displayName: "John Doe" },
				created: "2024-01-15T11:00:00.000Z",
				body: {
					type: "doc",
					content: [
						{
							type: "paragraph",
							content: [
								{
									type: "text",
									text: "I've confirmed this issue with multiple test accounts. The problem seems to be in the login form submission. When I test the API endpoint directly with curl, authentication works fine with the same credentials.",
								},
							],
						},
					],
				},
			},
			{
				author: { displayName: "Jane Smith" },
				created: "2024-01-15T14:30:00.000Z",
				body: {
					type: "doc",
					content: [
						{
							type: "paragraph",
							content: [
								{
									type: "text",
									text: "Looking at the code, I suspect the issue is in src/components/LoginForm.tsx. The form is likely not URL-encoding the password field before sending to the API. We should check the handleSubmit function.",
								},
							],
						},
					],
				},
			},
			{
				author: { displayName: "DevOps Team" },
				created: "2024-01-16T09:00:00.000Z",
				body: {
					type: "doc",
					content: [
						{
							type: "paragraph",
							content: [
								{
									type: "text",
									text: "Server logs confirm that passwords with @ symbols are being truncated at the @ character. This is definitely a URL encoding issue. The API gateway might also need to be configured to handle encoded special characters properly.",
								},
							],
						},
					],
				},
			},
		],

		customFields: {
			customfield_10001: "High",
			customfield_10002: "Production",
			customfield_10003: "15% of users affected",
		},
	}
}

/**
 * Create sample bug data in Markdown format
 */
function createSampleMarkdown(bug: JiraIssueDetails): string {
	let markdown = `# ${bug.key}: ${bug.summary}\n\n`
	markdown += `**Issue Type:** ${bug.issueType}\n`
	markdown += `**Status:** ${bug.status}\n`
	markdown += `**Priority:** ${bug.priority}\n`
	markdown += `**Reporter:** ${bug.reporter || "Unknown"}\n`
	markdown += `**Assignee:** ${bug.assignee || "Unassigned"}\n`
	markdown += `**Created:** ${bug.created}\n`
	markdown += `**Updated:** ${bug.updated}\n\n`

	if (bug.labels && bug.labels.length > 0) {
		markdown += `**Labels:** ${bug.labels.join(", ")}\n\n`
	}

	if (bug.components && bug.components.length > 0) {
		markdown += `**Components:** ${bug.components.map((c: any) => c.name).join(", ")}\n\n`
	}

	markdown += `## Description\n\n${bug.description}\n\n`

	if (bug.reproductionSteps) {
		markdown += `## Steps to Reproduce\n\n${bug.reproductionSteps}\n\n`
	}

	if (bug.expectedBehavior) {
		markdown += `## Expected Behavior\n\n${bug.expectedBehavior}\n\n`
	}

	if (bug.actualBehavior) {
		markdown += `## Actual Behavior\n\n${bug.actualBehavior}\n\n`
	}

	if (bug.environment) {
		markdown += `## Environment\n\n${bug.environment}\n\n`
	}

	if (bug.attachments && bug.attachments.length > 0) {
		markdown += `## Attachments\n\n`
		bug.attachments.forEach((att: any) => {
			markdown += `- [${att.filename}](${att.content}) (${att.size} bytes)\n`
		})
		markdown += `\n`
	}

	if (bug.comments && bug.comments.length > 0) {
		markdown += `## Comments\n\n`
		bug.comments.forEach((comment: any) => {
			const author = comment.author?.displayName || "Unknown"
			const created = comment.created || ""
			const body = comment.body?.content?.[0]?.content?.[0]?.text || ""
			markdown += `### ${author} - ${created}\n\n${body}\n\n`
		})
	}

	return markdown
}

/**
 * Main function
 */
function main() {
	console.log("Creating sample JIRA bug data for testing...\n")

	// Create output directory
	const outputDir = path.join(process.cwd(), "jira-data")
	if (!fs.existsSync(outputDir)) {
		fs.mkdirSync(outputDir, { recursive: true })
	}

	// Create sample bug
	const sampleBug = createSampleBug()

	// Save JSON
	const jsonPath = path.join(outputDir, "BBT-1_bug_details.json")
	fs.writeFileSync(jsonPath, JSON.stringify(sampleBug, null, 2), "utf-8")
	console.log(`✓ Created sample JSON: ${jsonPath}`)

	// Save Markdown
	const markdown = createSampleMarkdown(sampleBug)
	const mdPath = path.join(outputDir, "BBT-1_bug_details.md")
	fs.writeFileSync(mdPath, markdown, "utf-8")
	console.log(`✓ Created sample Markdown: ${mdPath}`)

	console.log("\n=== Sample Bug Created ===")
	console.log(`Ticket: ${sampleBug.key}`)
	console.log(`Summary: ${sampleBug.summary}`)
	console.log(`Priority: ${sampleBug.priority}`)
	console.log(`\nYou can now test the analysis script:`)
	console.log(`  npx ts-node scripts/analyze-bug.ts BBT-1\n`)
}

// Run
main()
