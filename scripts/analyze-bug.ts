/**
 * Bug Analysis Script
 *
 * This script demonstrates how to programmatically analyze the fetched JIRA bug data
 * to extract actionable information for implementing a fix.
 *
 * Usage:
 *   ts-node scripts/analyze-bug.ts <TICKET_ID>
 *
 * Example:
 *   ts-node scripts/analyze-bug.ts BBT-1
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
	reproductionSteps?: string
	expectedBehavior?: string
	actualBehavior?: string
	attachments?: any[]
	comments?: any[]
	environment?: string
}

interface BugAnalysis {
	ticketId: string
	severity: "Critical" | "High" | "Medium" | "Low"
	affectedAreas: string[]
	suggestedFiles: string[]
	testStrategy: string
	implementationNotes: string[]
	dependencies: string[]
	estimatedComplexity: "Simple" | "Moderate" | "Complex"
}

/**
 * Load bug details from JSON file
 */
function loadBugDetails(ticketId: string): JiraIssueDetails {
	const dataDir = path.join(process.cwd(), "jira-data")
	const filename = `${ticketId.replace("/", "-")}_bug_details.json`
	const filepath = path.join(dataDir, filename)

	if (!fs.existsSync(filepath)) {
		throw new Error(
			`Bug details file not found: ${filepath}\n` + `Please run: ts-node scripts/fetch-jira-ticket.ts ${ticketId}`,
		)
	}

	const data = fs.readFileSync(filepath, "utf-8")
	return JSON.parse(data)
}

/**
 * Analyze bug priority and determine severity
 */
function determineSeverity(bug: JiraIssueDetails): "Critical" | "High" | "Medium" | "Low" {
	const priority = bug.priority.toLowerCase()
	const labels = bug.labels.map((l) => l.toLowerCase())

	if (priority.includes("blocker") || labels.includes("critical")) {
		return "Critical"
	} else if (priority.includes("critical") || priority.includes("high")) {
		return "High"
	} else if (priority.includes("medium") || priority.includes("normal")) {
		return "Medium"
	} else {
		return "Low"
	}
}

/**
 * Extract affected areas from components and labels
 */
function identifyAffectedAreas(bug: JiraIssueDetails): string[] {
	const areas = new Set<string>()

	// Add components
	bug.components.forEach((component: any) => {
		if (component.name) {
			areas.add(component.name)
		}
	})

	// Add relevant labels
	bug.labels.forEach((label) => {
		if (
			label.includes("ui") ||
			label.includes("api") ||
			label.includes("backend") ||
			label.includes("frontend") ||
			label.includes("database")
		) {
			areas.add(label)
		}
	})

	// Analyze description for area mentions
	const description = bug.description.toLowerCase()
	if (description.includes("ui") || description.includes("interface")) {
		areas.add("UI/Frontend")
	}
	if (description.includes("api") || description.includes("endpoint")) {
		areas.add("API")
	}
	if (description.includes("database") || description.includes("query")) {
		areas.add("Database")
	}
	if (description.includes("authentication") || description.includes("auth")) {
		areas.add("Authentication")
	}

	return Array.from(areas)
}

/**
 * Suggest files that might need changes based on bug description
 */
function suggestAffectedFiles(bug: JiraIssueDetails): string[] {
	const files: string[] = []
	const description = bug.description.toLowerCase()
	const summary = bug.summary.toLowerCase()
	const combinedText = `${description} ${summary}`

	// Look for file extensions or paths mentioned
	const filePatterns = [
		/([a-zA-Z0-9_-]+\.(ts|js|tsx|jsx|py|java|cpp|h|css|scss|html))/g,
		/([a-zA-Z0-9_/-]+\/[a-zA-Z0-9_-]+\.[a-zA-Z]+)/g,
	]

	filePatterns.forEach((pattern) => {
		const matches = combinedText.match(pattern)
		if (matches) {
			files.push(...matches)
		}
	})

	// Add common files based on component
	bug.components.forEach((component: any) => {
		const name = component.name.toLowerCase()
		if (name.includes("auth")) {
			files.push("src/auth/", "src/authentication/")
		}
		if (name.includes("ui") || name.includes("view")) {
			files.push("src/components/", "src/views/")
		}
		if (name.includes("api")) {
			files.push("src/api/", "src/services/")
		}
	})

	return [...new Set(files)]
}

/**
 * Generate test strategy based on bug details
 */
function generateTestStrategy(bug: JiraIssueDetails): string {
	let strategy = ""

	if (bug.reproductionSteps) {
		strategy += "1. Write a test that reproduces the bug:\n"
		strategy += "   - Follow the reproduction steps provided\n"
		strategy += "   - Verify the test fails with the current code\n\n"
	}

	if (bug.expectedBehavior && bug.actualBehavior) {
		strategy += "2. Create assertion tests:\n"
		strategy += `   - Expected: ${bug.expectedBehavior.substring(0, 100)}...\n`
		strategy += `   - Currently producing: ${bug.actualBehavior.substring(0, 100)}...\n\n`
	}

	strategy += "3. Consider edge cases:\n"
	strategy += "   - Test with different inputs\n"
	strategy += "   - Test boundary conditions\n"
	strategy += "   - Test error handling\n\n"

	strategy += "4. Regression testing:\n"
	strategy += "   - Ensure existing functionality still works\n"
	strategy += "   - Run full test suite after fix\n"

	return strategy
}

/**
 * Generate implementation notes based on bug analysis
 */
function generateImplementationNotes(bug: JiraIssueDetails): string[] {
	const notes: string[] = []

	notes.push(`Ticket: ${bug.key} - ${bug.summary}`)
	notes.push(`Priority: ${bug.priority} | Status: ${bug.status}`)

	if (bug.reproductionSteps) {
		notes.push("\nReproduction Steps:")
		notes.push(bug.reproductionSteps.substring(0, 500) + "...")
	}

	if (bug.environment) {
		notes.push(`\nEnvironment: ${bug.environment}`)
	}

	if (bug.components.length > 0) {
		notes.push(`\nAffected Components: ${bug.components.map((c) => c.name).join(", ")}`)
	}

	if (bug.attachments && bug.attachments.length > 0) {
		notes.push(`\nAttachments: ${bug.attachments.length} file(s) available for reference`)
	}

	if (bug.comments && bug.comments.length > 0) {
		notes.push(`\nComments: ${bug.comments.length} comment(s) with additional context`)
	}

	return notes
}

/**
 * Estimate complexity based on bug details
 */
function estimateComplexity(bug: JiraIssueDetails): "Simple" | "Moderate" | "Complex" {
	let complexityScore = 0

	// Factor 1: Number of affected components
	complexityScore += bug.components.length

	// Factor 2: Description length (longer = potentially more complex)
	if (bug.description.length > 1000) complexityScore += 2
	else if (bug.description.length > 500) complexityScore += 1

	// Factor 3: Number of comments (indicates discussion/complexity)
	if (bug.comments) {
		if (bug.comments.length > 10) complexityScore += 2
		else if (bug.comments.length > 5) complexityScore += 1
	}

	// Factor 4: Keywords indicating complexity
	const complexKeywords = ["integration", "refactor", "architecture", "design", "performance"]
	const description = bug.description.toLowerCase()
	complexKeywords.forEach((keyword) => {
		if (description.includes(keyword)) complexityScore += 1
	})

	if (complexityScore <= 2) return "Simple"
	if (complexityScore <= 5) return "Moderate"
	return "Complex"
}

/**
 * Identify potential dependencies
 */
function identifyDependencies(bug: JiraIssueDetails): string[] {
	const dependencies: string[] = []
	const description = bug.description.toLowerCase()

	// Check for common dependencies
	const depKeywords = {
		react: "React",
		vue: "Vue.js",
		angular: "Angular",
		express: "Express.js",
		database: "Database",
		redis: "Redis",
		mongodb: "MongoDB",
		postgresql: "PostgreSQL",
		mysql: "MySQL",
		docker: "Docker",
		kubernetes: "Kubernetes",
		aws: "AWS",
		azure: "Azure",
	}

	Object.entries(depKeywords).forEach(([keyword, name]) => {
		if (description.includes(keyword)) {
			dependencies.push(name)
		}
	})

	return dependencies
}

/**
 * Perform comprehensive bug analysis
 */
function analyzeBug(bug: JiraIssueDetails): BugAnalysis {
	return {
		ticketId: bug.key,
		severity: determineSeverity(bug),
		affectedAreas: identifyAffectedAreas(bug),
		suggestedFiles: suggestAffectedFiles(bug),
		testStrategy: generateTestStrategy(bug),
		implementationNotes: generateImplementationNotes(bug),
		dependencies: identifyDependencies(bug),
		estimatedComplexity: estimateComplexity(bug),
	}
}

/**
 * Print analysis results
 */
function printAnalysis(analysis: BugAnalysis): void {
	console.log("\n╔════════════════════════════════════════════════════════════╗")
	console.log("║           BUG ANALYSIS REPORT                              ║")
	console.log("╚════════════════════════════════════════════════════════════╝\n")

	console.log(`📋 Ticket ID: ${analysis.ticketId}`)
	console.log(`🚨 Severity: ${analysis.severity}`)
	console.log(`📊 Estimated Complexity: ${analysis.estimatedComplexity}\n`)

	console.log("🎯 Affected Areas:")
	if (analysis.affectedAreas.length > 0) {
		analysis.affectedAreas.forEach((area) => {
			console.log(`   • ${area}`)
		})
	} else {
		console.log("   • Not specified")
	}

	console.log("\n📁 Suggested Files to Review:")
	if (analysis.suggestedFiles.length > 0) {
		analysis.suggestedFiles.slice(0, 10).forEach((file) => {
			console.log(`   • ${file}`)
		})
		if (analysis.suggestedFiles.length > 10) {
			console.log(`   ... and ${analysis.suggestedFiles.length - 10} more`)
		}
	} else {
		console.log("   • Review components based on affected areas")
	}

	if (analysis.dependencies.length > 0) {
		console.log("\n🔗 Identified Dependencies:")
		analysis.dependencies.forEach((dep) => {
			console.log(`   • ${dep}`)
		})
	}

	console.log("\n🧪 Test Strategy:")
	console.log(
		analysis.testStrategy
			.split("\n")
			.map((line) => `   ${line}`)
			.join("\n"),
	)

	console.log("\n📝 Implementation Notes:")
	analysis.implementationNotes.forEach((note) => {
		console.log(`   ${note}`)
	})

	console.log("\n✅ Next Steps:")
	console.log("   1. Review the bug details in jira-data/")
	console.log("   2. Reproduce the issue locally")
	console.log("   3. Write failing tests")
	console.log("   4. Implement the fix")
	console.log("   5. Verify all tests pass")
	console.log("   6. Update JIRA ticket with resolution\n")
}

/**
 * Save analysis to file
 */
function saveAnalysis(analysis: BugAnalysis): void {
	const outputDir = path.join(process.cwd(), "jira-data")
	const filename = `${analysis.ticketId.replace("/", "-")}_analysis.json`
	const filepath = path.join(outputDir, filename)

	fs.writeFileSync(filepath, JSON.stringify(analysis, null, 2), "utf-8")
	console.log(`📊 Analysis saved to: ${filepath}\n`)
}

/**
 * Main execution
 */
async function main() {
	try {
		const ticketId = process.argv[2]

		if (!ticketId) {
			console.error("Error: Please provide a JIRA ticket ID")
			console.error("Usage: ts-node scripts/analyze-bug.ts <TICKET_ID>")
			console.error("Example: ts-node scripts/analyze-bug.ts BBT-1")
			process.exit(1)
		}

		console.log(`Analyzing bug ${ticketId}...\n`)

		// Load bug details
		const bugDetails = loadBugDetails(ticketId)

		// Perform analysis
		const analysis = analyzeBug(bugDetails)

		// Print results
		printAnalysis(analysis)

		// Save analysis
		saveAnalysis(analysis)
	} catch (error) {
		console.error("Error analyzing bug:", error)
		process.exit(1)
	}
}

// Run the script
main()
