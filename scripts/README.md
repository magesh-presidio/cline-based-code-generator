# JIRA Integration Scripts

This directory contains scripts for fetching and analyzing JIRA bug tickets to facilitate bug fixing workflows.

## Available Scripts

### 1. `fetch-jira-ticket.ts`
**Purpose**: Fetches complete bug information from JIRA using the REST API.

**Features**:
- Fetches full issue details including description, fields, and metadata
- Downloads comments and discussion threads
- Extracts structured bug information (reproduction steps, expected/actual behavior)
- Parses Atlassian Document Format (ADF) content
- Saves data in both JSON and Markdown formats

**Usage**:
```bash
npx ts-node scripts/fetch-jira-ticket.ts <TICKET_ID>
```

**Example**:
```bash
export JIRA_HOST="presidio-ppe.atlassian.net"
export JIRA_USERNAME="your-email@example.com"
export JIRA_API_TOKEN="your-token"

npx ts-node scripts/fetch-jira-ticket.ts BBT-1
```

**Output**:
- `jira-data/<TICKET_ID>_bug_details.json` - Complete structured data
- `jira-data/<TICKET_ID>_bug_details.md` - Human-readable format

### 2. `fetch-jira.sh`
**Purpose**: Shell wrapper for the TypeScript fetch script with better error handling.

**Features**:
- Validates environment variables before execution
- Provides colored output for better readability
- Handles errors gracefully
- Automatically uses ts-node or npx

**Usage**:
```bash
./scripts/fetch-jira.sh <TICKET_ID>
```

**Example**:
```bash
source .env.jira
./scripts/fetch-jira.sh BBT-1
```

### 3. `analyze-bug.ts`
**Purpose**: Analyzes fetched bug data to extract actionable implementation insights.

**Features**:
- Determines bug severity and complexity
- Identifies affected areas and components
- Suggests files that may need changes
- Generates test strategy
- Provides implementation notes
- Identifies technical dependencies

**Usage**:
```bash
npx ts-node scripts/analyze-bug.ts <TICKET_ID>
```

**Example**:
```bash
# First fetch the bug
./scripts/fetch-jira.sh BBT-1

# Then analyze it
npx ts-node scripts/analyze-bug.ts BBT-1
```

**Output**:
- Console: Formatted analysis report
- `jira-data/<TICKET_ID>_analysis.json` - Analysis data

## Setup

### Prerequisites
- Node.js (v14+)
- npm or npx
- TypeScript (or ts-node)
- JIRA account with access to the instance

### Environment Variables

Create a `.env.jira` file in the project root:

```bash
# Copy the example file
cp .env.jira.example .env.jira

# Edit with your credentials
nano .env.jira
```

Required variables:

```bash
# JIRA instance
JIRA_HOST=presidio-ppe.atlassian.net

# Option 1: API Token (Recommended)
JIRA_USERNAME=your-email@example.com
JIRA_API_TOKEN=your-api-token

# Option 2: Personal Access Token
JIRA_PERSONAL_ACCESS_TOKEN=your-pat-token
```

Load variables:
```bash
source .env.jira
```

### Getting JIRA API Token

1. Go to https://id.atlassian.com/manage-profile/security/api-tokens
2. Click "Create API token"
3. Name it (e.g., "HAI Development")
4. Copy and save the token securely

## Workflow Examples

### Basic Workflow
```bash
# 1. Set up credentials
source .env.jira

# 2. Fetch bug
./scripts/fetch-jira.sh BBT-1

# 3. Analyze bug
npx ts-node scripts/analyze-bug.ts BBT-1

# 4. Review data
cat jira-data/BBT-1_bug_details.md
```

### Batch Processing
```bash
# Fetch multiple tickets
for ticket in BBT-1 BBT-2 BBT-3; do
  ./scripts/fetch-jira.sh "$ticket"
  npx ts-node scripts/analyze-bug.ts "$ticket"
done
```

### Integration with Git
```bash
# Fetch and commit bug info
./scripts/fetch-jira.sh BBT-1
git checkout -b fix/BBT-1
git add jira-data/BBT-1*
git commit -m "Add BBT-1 bug details for reference"
```

### CI/CD Integration
```yaml
# .github/workflows/fetch-bug.yml
name: Fetch Bug Details

on:
  workflow_dispatch:
    inputs:
      ticket_id:
        description: 'JIRA Ticket ID'
        required: true

jobs:
  fetch:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node
        uses: actions/setup-node@v2
        with:
          node-version: '16'
      
      - name: Fetch Bug
        env:
          JIRA_HOST: ${{ secrets.JIRA_HOST }}
          JIRA_USERNAME: ${{ secrets.JIRA_USERNAME }}
          JIRA_API_TOKEN: ${{ secrets.JIRA_API_TOKEN }}
        run: |
          npm install -g ts-node
          npx ts-node scripts/fetch-jira-ticket.ts ${{ github.event.inputs.ticket_id }}
      
      - name: Upload Artifacts
        uses: actions/upload-artifact@v2
        with:
          name: bug-details
          path: jira-data/
```

## Script Details

### Data Structures

#### JiraIssueDetails
```typescript
interface JiraIssueDetails {
  key: string;                    // Ticket ID (e.g., "BBT-1")
  summary: string;                // Brief description
  description: string;            // Full description
  issueType: string;              // Type (Bug, Story, etc.)
  status: string;                 // Current status
  priority: string;               // Priority level
  reporter?: string;              // Who reported it
  assignee?: string;              // Who's assigned
  created: string;                // Creation date
  updated: string;                // Last update
  labels: string[];               // Labels
  components: any[];              // Affected components
  reproductionSteps?: string;     // How to reproduce
  expectedBehavior?: string;      // What should happen
  actualBehavior?: string;        // What actually happens
  attachments?: any[];            // Files attached
  comments?: any[];               // Comments
  environment?: string;           // Environment details
}
```

#### BugAnalysis
```typescript
interface BugAnalysis {
  ticketId: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  affectedAreas: string[];
  suggestedFiles: string[];
  testStrategy: string;
  implementationNotes: string[];
  dependencies: string[];
  estimatedComplexity: 'Simple' | 'Moderate' | 'Complex';
}
```

### Output Formats

#### JSON Output
Complete structured data preserving all fields and relationships.

**Location**: `jira-data/<TICKET_ID>_bug_details.json`

**Use for**:
- Programmatic access
- Integration with other tools
- Data analysis
- Archival purposes

#### Markdown Output
Human-readable formatted document with clear sections.

**Location**: `jira-data/<TICKET_ID>_bug_details.md`

**Use for**:
- Quick review
- Documentation
- Sharing with team
- Reference during development

#### Analysis Output
Actionable insights and recommendations.

**Location**: `jira-data/<TICKET_ID>_analysis.json`

**Use for**:
- Planning implementation
- Estimating effort
- Identifying dependencies
- Creating test plans

## Error Handling

### Common Errors

#### Authentication Errors (401)
```
Error: HTTP 401: Unauthorized
```

**Solution**:
- Verify JIRA_USERNAME is correct
- Check JIRA_API_TOKEN hasn't expired
- Regenerate API token if needed

#### Permission Errors (403/404)
```
Error: HTTP 403: Forbidden
```

**Solution**:
- Verify you have access to the project
- Check ticket ID is correct
- Ensure your user has read permissions

#### Network Errors
```
Error: getaddrinfo ENOTFOUND
```

**Solution**:
- Check JIRA_HOST is correct (without https://)
- Verify network connectivity
- Check firewall/proxy settings

#### Missing Environment Variables
```
Error: JIRA_HOST environment variable is required
```

**Solution**:
```bash
# Load environment variables
source .env.jira

# Or export manually
export JIRA_HOST="presidio-ppe.atlassian.net"
export JIRA_USERNAME="your-email"
export JIRA_API_TOKEN="your-token"
```

## Best Practices

### Security
1. **Never commit credentials**
   - `.env.jira` is in `.gitignore`
   - Use environment variables
   - Rotate tokens regularly

2. **Limit token scope**
   - Only grant necessary permissions
   - Use separate tokens for different purposes

3. **Protect token files**
   ```bash
   chmod 600 .env.jira
   ```

### Efficiency
1. **Batch operations**
   - Process multiple tickets in loops
   - Cache data when possible

2. **Error recovery**
   - Log failures
   - Implement retry logic for network issues

3. **Data management**
   - Clean up old data periodically
   - Archive important bug reports

### Documentation
1. **Commit bug data with branches**
   - Helps track what was being fixed
   - Provides context in git history

2. **Update analysis as understanding improves**
   - Re-run analysis after deeper investigation
   - Add manual notes to markdown files

## Extending the Scripts

### Adding Custom Fields

Edit `fetch-jira-ticket.ts`:

```typescript
function extractCustomFields(fields: any): any {
  const customFields: any = {};
  
  // Add your custom field extraction
  if (fields.customfield_10001) {
    customFields.myCustomField = fields.customfield_10001;
  }
  
  return customFields;
}
```

### Custom Analysis Logic

Edit `analyze-bug.ts`:

```typescript
function customAnalysis(bug: JiraIssueDetails): any {
  // Add your custom analysis logic
  return {
    myMetric: calculateMetric(bug),
    myInsight: extractInsight(bug)
  };
}
```

### Adding New Output Formats

```typescript
function saveIssueToHTML(issue: JiraIssueDetails, outputDir: string): void {
  const html = generateHTML(issue);
  fs.writeFileSync(
    path.join(outputDir, `${issue.key}.html`),
    html,
    'utf-8'
  );
}
```

## Testing the Scripts

### Manual Testing
```bash
# Test with a known ticket
./scripts/fetch-jira.sh BBT-1

# Verify output
ls -la jira-data/
cat jira-data/BBT-1_bug_details.md
```

### Automated Testing
```bash
# Add to package.json scripts
npm run test:jira
```

```json
{
  "scripts": {
    "test:jira": "ts-node scripts/test-jira-integration.ts"
  }
}
```

## Support and Resources

### Documentation
- [Main Integration Guide](../JIRA_INTEGRATION_GUIDE.md)
- [Quick Start Guide](../BBT-1_QUICK_START.md)
- [Atlassian JIRA API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/)

### Troubleshooting
See the troubleshooting section in `JIRA_INTEGRATION_GUIDE.md`

### Contributing
Improvements to the scripts are welcome! Please ensure:
- Error handling is robust
- Documentation is updated
- Security best practices are followed
- Code is well-commented

## Changelog

### v1.0.0 (Current)
- Initial implementation
- Support for Atlassian Cloud and Data Center
- JSON and Markdown output
- Bug analysis functionality
- Shell wrapper for better UX

## License

Same as the main project - Apache 2.0
