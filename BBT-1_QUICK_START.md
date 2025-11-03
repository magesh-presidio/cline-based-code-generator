# BBT-1 Bug Fix - Quick Start Guide

This guide will help you quickly fetch and analyze the BBT-1 bug from JIRA.

## Quick Setup (3 Steps)

### Step 1: Get Your JIRA API Token

1. Visit: https://id.atlassian.com/manage-profile/security/api-tokens
2. Click "Create API token"
3. Name it "HAI Development"
4. Copy the token

### Step 2: Configure Credentials

Create a `.env.jira` file (or copy from example):

```bash
cp .env.jira.example .env.jira
```

Edit `.env.jira` and add your credentials:

```bash
JIRA_HOST=presidio-ppe.atlassian.net
JIRA_USERNAME=your-email@example.com
JIRA_API_TOKEN=paste-your-token-here
```

Load the environment variables:

```bash
source .env.jira
```

### Step 3: Fetch the Bug

Run the fetch script:

```bash
# Using the shell wrapper (recommended)
./scripts/fetch-jira.sh BBT-1

# Or directly with TypeScript
npx ts-node scripts/fetch-jira-ticket.ts BBT-1
```

## What You'll Get

After running the script, you'll have:

### 📁 `jira-data/BBT-1_bug_details.json`
Complete structured data including:
- Bug description
- Reproduction steps
- Expected vs Actual behavior
- Affected components
- Attachments and screenshots
- All comments and discussion
- Custom fields

### 📄 `jira-data/BBT-1_bug_details.md`
Human-readable format with:
- Clear sections for each aspect
- Easy-to-read formatting
- Direct links to attachments

## Analyze the Bug

After fetching, analyze the bug data:

```bash
npx ts-node scripts/analyze-bug.ts BBT-1
```

This will provide:
- Severity assessment
- Affected areas
- Suggested files to review
- Test strategy
- Implementation notes
- Complexity estimate

## Using the Information

### 1. Quick Review
```bash
# Read the markdown file
cat jira-data/BBT-1_bug_details.md

# Or open in your editor
code jira-data/BBT-1_bug_details.md
```

### 2. Programmatic Access
```typescript
import * as fs from 'fs';

// Load the bug data
const bug = JSON.parse(
  fs.readFileSync('jira-data/BBT-1_bug_details.json', 'utf-8')
);

// Access specific fields
console.log('Summary:', bug.summary);
console.log('Steps:', bug.reproductionSteps);
console.log('Expected:', bug.expectedBehavior);
console.log('Actual:', bug.actualBehavior);
```

### 3. View in VS Code
```bash
# Open the JIRA data directory
code jira-data/
```

## Workflow for Fixing BBT-1

1. **Understand the Bug**
   ```bash
   # Fetch bug details
   ./scripts/fetch-jira.sh BBT-1
   
   # Analyze the bug
   npx ts-node scripts/analyze-bug.ts BBT-1
   
   # Read the details
   cat jira-data/BBT-1_bug_details.md
   ```

2. **Reproduce the Issue**
   - Follow the reproduction steps from the bug report
   - Verify you can see the issue locally
   - Document your findings

3. **Write Failing Tests**
   ```bash
   # Create a test file based on the bug
   # Tests should fail before the fix
   npm run test
   ```

4. **Implement the Fix**
   - Review suggested files from analysis
   - Make necessary code changes
   - Follow expected behavior from bug report

5. **Verify the Fix**
   ```bash
   # Run tests
   npm run test
   
   # Compile
   npm run compile
   
   # Test manually following reproduction steps
   ```

6. **Update Documentation**
   - Update any relevant docs
   - Add comments about the fix
   - Update JIRA ticket

## Troubleshooting

### Can't Connect to JIRA
```bash
# Verify environment variables
echo $JIRA_HOST
echo $JIRA_USERNAME

# Test manually
curl -u "$JIRA_USERNAME:$JIRA_API_TOKEN" \
  "https://$JIRA_HOST/rest/api/3/issue/BBT-1"
```

### Permission Denied
- Verify you have access to the BBT project
- Check your JIRA token hasn't expired
- Ensure you're using the correct email/username

### Script Errors
```bash
# Install dependencies
npm install

# Check TypeScript compilation
npx tsc scripts/fetch-jira-ticket.ts --noEmit
```

## Advanced Usage

### Fetch Multiple Tickets
```bash
# Create a list
for ticket in BBT-1 BBT-2 BBT-3; do
  ./scripts/fetch-jira.sh $ticket
done
```

### Integrate with Git Branch
```bash
# Create a branch with bug info
./scripts/fetch-jira.sh BBT-1
git checkout -b fix/BBT-1
git add jira-data/
git commit -m "Add BBT-1 bug details for reference"
```

### Export Analysis Report
```bash
# Fetch and analyze in one go
./scripts/fetch-jira.sh BBT-1 && \
npx ts-node scripts/analyze-bug.ts BBT-1

# Open all related files
code jira-data/BBT-1*
```

## Quick Reference

| Command | Purpose |
|---------|---------|
| `./scripts/fetch-jira.sh BBT-1` | Fetch bug from JIRA |
| `npx ts-node scripts/analyze-bug.ts BBT-1` | Analyze bug details |
| `cat jira-data/BBT-1_bug_details.md` | View bug info |
| `code jira-data/` | Open in VS Code |

## Need Help?

- **JIRA Integration Guide**: See `JIRA_INTEGRATION_GUIDE.md`
- **Script Issues**: Check the scripts directory README
- **API Documentation**: https://developer.atlassian.com/cloud/jira/platform/rest/v3/

## Security Note

⚠️ **Important**: Never commit your `.env.jira` file or API tokens to version control!

The `.gitignore` file is already configured to exclude:
- `.env.jira`
- `jira-data/` directory
- `*.jira.log` files

## Next Steps

After fetching BBT-1:

1. ✅ Review bug details thoroughly
2. ✅ Run the analysis script
3. ✅ Reproduce the issue locally
4. ✅ Write tests that demonstrate the bug
5. ✅ Implement the fix
6. ✅ Verify tests pass
7. ✅ Update JIRA with resolution

---

**Ready to start?** Run: `./scripts/fetch-jira.sh BBT-1`
