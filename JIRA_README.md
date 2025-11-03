# JIRA Integration - Complete Documentation Index

## 🎯 Quick Access

### For BBT-1 Specifically
👉 **[BBT-1 Quick Start Guide](BBT-1_QUICK_START.md)** - Get started with BBT-1 in 3 steps

### For General JIRA Integration
- **[Integration Summary](JIRA_INTEGRATION_SUMMARY.md)** - Overview of what's been created
- **[Integration Guide](JIRA_INTEGRATION_GUIDE.md)** - Complete setup and usage guide
- **[Scripts Documentation](scripts/README.md)** - Detailed script documentation

## 📚 Documentation Structure

```
JIRA Integration Documentation
├── JIRA_README.md (this file)           # Index and quick reference
├── BBT-1_QUICK_START.md                 # Quick start for BBT-1
├── JIRA_INTEGRATION_SUMMARY.md          # Implementation overview
├── JIRA_INTEGRATION_GUIDE.md            # Complete integration guide
├── .env.jira.example                    # Configuration template
└── scripts/
    ├── README.md                        # Script documentation
    ├── fetch-jira-ticket.ts            # Main fetch script
    ├── fetch-jira.sh                   # Shell wrapper
    ├── analyze-bug.ts                  # Bug analysis script
    └── test-jira-integration.ts        # Test data generator
```

## 🚀 Quick Start Commands

### Setup (First Time Only)
```bash
# 1. Copy configuration template
cp .env.jira.example .env.jira

# 2. Edit with your credentials
nano .env.jira

# 3. Load environment variables
source .env.jira
```

### Fetch a Bug
```bash
# Using shell wrapper (recommended)
./scripts/fetch-jira.sh BBT-1

# Or directly with TypeScript
npx tsx scripts/fetch-jira-ticket.ts BBT-1
```

### Analyze a Bug
```bash
npx tsx scripts/analyze-bug.ts BBT-1
```

### Test Without JIRA Access
```bash
# Create sample data
npx tsx scripts/test-jira-integration.ts

# Analyze sample data
npx tsx scripts/analyze-bug.ts BBT-1
```

## 📖 Documentation by Use Case

### I Want To...

#### **Start Working on BBT-1**
👉 Read: [BBT-1_QUICK_START.md](BBT-1_QUICK_START.md)
- 3-step setup
- Fetch BBT-1 bug details
- Analyze and implement fix

#### **Understand the Integration**
👉 Read: [JIRA_INTEGRATION_SUMMARY.md](JIRA_INTEGRATION_SUMMARY.md)
- What's been created
- How it works
- Data flow diagrams
- Output structure

#### **Set Up JIRA Integration**
👉 Read: [JIRA_INTEGRATION_GUIDE.md](JIRA_INTEGRATION_GUIDE.md)
- Prerequisites
- Getting API tokens
- Configuration
- Troubleshooting

#### **Learn About the Scripts**
👉 Read: [scripts/README.md](scripts/README.md)
- Script features
- Usage examples
- Data structures
- Extension guide

#### **Customize or Extend**
👉 Read: [scripts/README.md](scripts/README.md#extending-the-scripts)
- Adding custom fields
- Custom analysis logic
- New output formats

## 🎓 Tutorials

### Tutorial 1: Fetch Your First Bug
```bash
# Step 1: Set up credentials
export JIRA_HOST="presidio-ppe.atlassian.net"
export JIRA_USERNAME="your-email@example.com"
export JIRA_API_TOKEN="your-token"

# Step 2: Fetch the bug
./scripts/fetch-jira.sh BBT-1

# Step 3: View the results
cat jira-data/BBT-1_bug_details.md
```

### Tutorial 2: Analyze and Fix a Bug
```bash
# Step 1: Fetch bug details
./scripts/fetch-jira.sh BBT-1

# Step 2: Run analysis
npx tsx scripts/analyze-bug.ts BBT-1

# Step 3: Review analysis output
cat jira-data/BBT-1_analysis.json

# Step 4: Open files in editor
code jira-data/
```

### Tutorial 3: Batch Processing
```bash
# Create a list of tickets
tickets=("BBT-1" "BBT-2" "BBT-3")

# Process all tickets
for ticket in "${tickets[@]}"; do
  echo "Processing $ticket..."
  ./scripts/fetch-jira.sh "$ticket"
  npx tsx scripts/analyze-bug.ts "$ticket"
done

# View all results
ls -la jira-data/
```

## 📊 What You Get

### For Each Bug Ticket

```
jira-data/
├── BBT-1_bug_details.json       # Complete structured data
├── BBT-1_bug_details.md         # Human-readable format  
└── BBT-1_analysis.json          # Analysis insights
```

### Data Includes

✅ **Bug Description**
- Summary and full description
- Issue type and priority
- Status and assignee

✅ **Reproduction Information**
- Step-by-step reproduction steps
- Expected behavior
- Actual behavior

✅ **Technical Details**
- Affected components
- Environment information
- Attachments and screenshots
- Version information

✅ **Discussion**
- All comments
- User feedback
- Team discussion

✅ **Analysis Insights**
- Severity assessment
- Complexity estimate
- Affected areas
- Suggested files
- Test strategy
- Dependencies

## 🔧 Configuration

### Environment Variables

```bash
# Required
JIRA_HOST=presidio-ppe.atlassian.net

# Option 1: API Token (Recommended)
JIRA_USERNAME=your-email@example.com
JIRA_API_TOKEN=your-api-token

# Option 2: Personal Access Token
JIRA_PERSONAL_ACCESS_TOKEN=your-pat-token
```

### Getting API Tokens

1. **API Token** (Atlassian Cloud):
   - Visit: https://id.atlassian.com/manage-profile/security/api-tokens
   - Create new token
   - Copy and save securely

2. **Personal Access Token** (Data Center/Server):
   - Go to JIRA instance
   - Profile → Personal Access Tokens
   - Create new token

## 🛠️ Available Scripts

| Script | Purpose | Usage |
|--------|---------|-------|
| `fetch-jira-ticket.ts` | Fetch bug from JIRA | `npx tsx scripts/fetch-jira-ticket.ts BBT-1` |
| `fetch-jira.sh` | Shell wrapper with validation | `./scripts/fetch-jira.sh BBT-1` |
| `analyze-bug.ts` | Analyze fetched bug | `npx tsx scripts/analyze-bug.ts BBT-1` |
| `test-jira-integration.ts` | Create sample data | `npx tsx scripts/test-jira-integration.ts` |

## 🎯 Common Workflows

### Development Workflow
```bash
# 1. Fetch bug
./scripts/fetch-jira.sh BBT-1

# 2. Create branch
git checkout -b fix/BBT-1

# 3. Commit bug details
git add jira-data/
git commit -m "Add BBT-1 bug details for reference"

# 4. Implement fix
# ... make your changes ...

# 5. Reference in commit
git commit -m "Fix authentication issue (BBT-1)"
```

### Analysis Workflow
```bash
# 1. Fetch and analyze
./scripts/fetch-jira.sh BBT-1
npx tsx scripts/analyze-bug.ts BBT-1

# 2. Review outputs
cat jira-data/BBT-1_bug_details.md
cat jira-data/BBT-1_analysis.json

# 3. Open in editor
code jira-data/
```

### Testing Workflow
```bash
# 1. Create sample data
npx tsx scripts/test-jira-integration.ts

# 2. Test analysis
npx tsx scripts/analyze-bug.ts BBT-1

# 3. Verify outputs
ls -la jira-data/
```

## 🔐 Security

### Protected Files (in .gitignore)
- `.env.jira` - Your credentials
- `jira-data/` - Bug data (may contain sensitive info)
- `*.jira.log` - Log files

### Best Practices
1. ✅ Use environment variables
2. ✅ Never commit credentials
3. ✅ Rotate tokens regularly
4. ✅ Limit token permissions
5. ✅ Use separate tokens per project

## 🐛 Troubleshooting

### Quick Fixes

**Can't connect to JIRA?**
```bash
# Verify credentials
echo $JIRA_HOST
echo $JIRA_USERNAME

# Test connection
curl -u "$JIRA_USERNAME:$JIRA_API_TOKEN" \
  "https://$JIRA_HOST/rest/api/3/issue/BBT-1"
```

**Script errors?**
```bash
# Install dependencies
npm install

# Use tsx instead of ts-node
npx tsx scripts/fetch-jira-ticket.ts BBT-1
```

**Missing data?**
- Check you have access to the ticket
- Verify ticket ID is correct
- Ensure token hasn't expired

### More Help
See troubleshooting sections in:
- [JIRA_INTEGRATION_GUIDE.md](JIRA_INTEGRATION_GUIDE.md#troubleshooting)
- [scripts/README.md](scripts/README.md#troubleshooting)

## 📞 Support

### Documentation
1. **BBT-1 Quick Start** - [BBT-1_QUICK_START.md](BBT-1_QUICK_START.md)
2. **Integration Summary** - [JIRA_INTEGRATION_SUMMARY.md](JIRA_INTEGRATION_SUMMARY.md)
3. **Complete Guide** - [JIRA_INTEGRATION_GUIDE.md](JIRA_INTEGRATION_GUIDE.md)
4. **Script Docs** - [scripts/README.md](scripts/README.md)

### External Resources
- [Atlassian JIRA REST API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/)
- [API Token Management](https://id.atlassian.com/manage-profile/security/api-tokens)

## ✅ Checklist

### Before Using JIRA Integration
- [ ] Read BBT-1_QUICK_START.md
- [ ] Get JIRA API token
- [ ] Create .env.jira file
- [ ] Test with sample data
- [ ] Fetch actual bug

### For Each Bug Fix
- [ ] Fetch bug details
- [ ] Run analysis
- [ ] Review all information
- [ ] Reproduce locally
- [ ] Write tests
- [ ] Implement fix
- [ ] Update JIRA

## 🎉 Ready to Start?

### For BBT-1:
```bash
# Quick start in 3 commands
source .env.jira
./scripts/fetch-jira.sh BBT-1
npx tsx scripts/analyze-bug.ts BBT-1
```

### For Testing:
```bash
# Try with sample data first
npx tsx scripts/test-jira-integration.ts
npx tsx scripts/analyze-bug.ts BBT-1
cat jira-data/BBT-1_bug_details.md
```

---

**Questions?** Check the detailed documentation linked above!
