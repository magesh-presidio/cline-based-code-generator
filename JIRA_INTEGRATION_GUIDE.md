# JIRA Integration Guide

This guide explains how to fetch bug information from JIRA tickets for implementing fixes.

## Overview

The repository includes a JIRA integration script that uses the JIRA REST API to fetch complete bug information including:
- Bug description
- Reproduction steps
- Expected behavior
- Actual behavior
- Affected components
- Priority and status
- Attachments and screenshots
- Comments and discussion
- Custom fields

## Prerequisites

1. **JIRA Access**: You need access to the JIRA instance at `presidio-ppe.atlassian.net`
2. **API Token**: You need either:
   - JIRA API Token (recommended for Atlassian Cloud)
   - Personal Access Token (for Jira Data Center/Server)

## Getting Your JIRA API Token

### For Atlassian Cloud (API Token)

1. Go to [https://id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens)
2. Click **Create API token**
3. Give it a label (e.g., "HAI Development")
4. Copy the token (you won't be able to see it again!)

### For Jira Data Center/Server (Personal Access Token)

1. Go to your JIRA instance
2. Click your profile icon → **Profile**
3. Click **Personal Access Tokens**
4. Create a new token with appropriate permissions

## Setup

### 1. Install Dependencies

The script uses Node.js built-in modules, but you may need ts-node:

```bash
npm install -g ts-node
# or use via npx
```

### 2. Set Environment Variables

Create a `.env` file in the project root or export environment variables:

```bash
# For API Token authentication (Atlassian Cloud)
export JIRA_HOST="presidio-ppe.atlassian.net"
export JIRA_USERNAME="your-email@example.com"
export JIRA_API_TOKEN="your-api-token-here"

# OR for Personal Access Token (Data Center/Server)
export JIRA_HOST="presidio-ppe.atlassian.net"
export JIRA_PERSONAL_ACCESS_TOKEN="your-personal-access-token"
```

**Security Note**: Never commit your API tokens to version control!

## Usage

### Fetch a Single Ticket

```bash
# Using ts-node
ts-node scripts/fetch-jira-ticket.ts BBT-1

# Or using npx
npx ts-node scripts/fetch-jira-ticket.ts BBT-1
```

### Output

The script creates a `jira-data` directory with two files per ticket:

1. **JSON file** (`BBT-1_bug_details.json`): Complete structured data
2. **Markdown file** (`BBT-1_bug_details.md`): Human-readable format

Example output structure:

```
jira-data/
├── BBT-1_bug_details.json
└── BBT-1_bug_details.md
```

## Understanding the Output

### JSON File Structure

```json
{
  "key": "BBT-1",
  "summary": "Brief description of the bug",
  "description": "Full description...",
  "issueType": "Bug",
  "status": "Open",
  "priority": "High",
  "reporter": "Reporter Name",
  "assignee": "Assignee Name",
  "created": "2024-01-01T00:00:00.000Z",
  "updated": "2024-01-02T00:00:00.000Z",
  "labels": ["bug", "critical"],
  "components": [{"name": "Component Name"}],
  "affectedVersions": [],
  "fixVersions": [],
  "environment": "OS, Browser, etc.",
  "attachments": [...],
  "comments": [...],
  "customFields": {...},
  "reproductionSteps": "Steps to reproduce...",
  "expectedBehavior": "What should happen...",
  "actualBehavior": "What actually happens..."
}
```

### Markdown File

The markdown file provides a well-formatted, easy-to-read version with sections for:
- Issue metadata
- Description
- Reproduction steps
- Expected vs Actual behavior
- Environment details
- Attachments
- Comments

## Troubleshooting

### Authentication Errors

If you get a 401 error:
- Verify your credentials are correct
- Check that your API token hasn't expired
- Ensure your user has access to the ticket

### Permission Errors

If you get a 403 or 404 error:
- Verify you have permission to view the ticket
- Check that the ticket ID is correct
- Ensure your user has access to the project

### Network Errors

If you get connection errors:
- Check that you can access the JIRA instance in your browser
- Verify the JIRA_HOST is correct (without https://)
- Check for any firewall or proxy issues

### Missing Fields

If some fields are empty:
- The ticket might not have all fields filled out
- Some custom fields might not be accessible
- Check the JSON file for raw field data

## Using the Fetched Data

Once you've fetched the bug information:

1. **Review the Markdown file** for a quick understanding
2. **Check the JSON file** for programmatic access to data
3. **Use the information** to:
   - Understand the bug
   - Reproduce the issue
   - Identify affected components
   - Plan the fix
   - Write tests

## Advanced Usage

### Fetching Multiple Tickets

Create a shell script to fetch multiple tickets:

```bash
#!/bin/bash
tickets=("BBT-1" "BBT-2" "BBT-3")

for ticket in "${tickets[@]}"; do
  echo "Fetching $ticket..."
  ts-node scripts/fetch-jira-ticket.ts "$ticket"
done
```

### Integrating with CI/CD

You can integrate this script into your CI/CD pipeline to automatically fetch bug information:

```yaml
# Example GitHub Actions workflow
- name: Fetch JIRA ticket
  env:
    JIRA_HOST: ${{ secrets.JIRA_HOST }}
    JIRA_USERNAME: ${{ secrets.JIRA_USERNAME }}
    JIRA_API_TOKEN: ${{ secrets.JIRA_API_TOKEN }}
  run: |
    npx ts-node scripts/fetch-jira-ticket.ts ${{ github.event.issue.title }}
```

### Parsing the Data Programmatically

```typescript
import * as fs from 'fs';
import * as path from 'path';

// Read the JSON file
const bugData = JSON.parse(
  fs.readFileSync('jira-data/BBT-1_bug_details.json', 'utf-8')
);

// Access specific fields
console.log('Bug Summary:', bugData.summary);
console.log('Reproduction Steps:', bugData.reproductionSteps);
console.log('Affected Components:', bugData.components.map(c => c.name));
```

## Support

For issues with:
- **JIRA access**: Contact your JIRA administrator
- **Script errors**: Check the troubleshooting section or file an issue
- **API questions**: Refer to [Atlassian JIRA REST API Documentation](https://developer.atlassian.com/cloud/jira/platform/rest/v3/)

## Security Best Practices

1. **Never commit credentials**: Add `.env` to `.gitignore`
2. **Use environment variables**: Don't hardcode tokens in scripts
3. **Rotate tokens regularly**: Create new tokens and revoke old ones
4. **Limit token scope**: Only grant necessary permissions
5. **Use CI/CD secrets**: Store tokens in secure secret managers

## Next Steps

After fetching the bug information:

1. Review the bug details thoroughly
2. Set up a local environment to reproduce the issue
3. Write failing tests that demonstrate the bug
4. Implement the fix
5. Verify the tests pass
6. Update the JIRA ticket with your progress

## Example: Fetching BBT-1

```bash
# Set up your credentials
export JIRA_HOST="presidio-ppe.atlassian.net"
export JIRA_USERNAME="your-email@example.com"
export JIRA_API_TOKEN="your-api-token"

# Fetch the ticket
ts-node scripts/fetch-jira-ticket.ts BBT-1

# View the results
cat jira-data/BBT-1_bug_details.md
```

This will fetch all the information about ticket BBT-1 and save it locally for reference during development.
