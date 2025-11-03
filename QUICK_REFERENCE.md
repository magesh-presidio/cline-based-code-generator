# JIRA Integration - Quick Reference Card

## 🚀 Commands

### Setup (One Time)
```bash
cp .env.jira.example .env.jira
# Edit .env.jira with your credentials
source .env.jira
```

### Fetch Bug
```bash
./scripts/fetch-jira.sh BBT-1
```

### Analyze Bug
```bash
npx tsx scripts/analyze-bug.ts BBT-1
```

### View Results
```bash
cat jira-data/BBT-1_bug_details.md
```

### Test Offline
```bash
npx tsx scripts/test-jira-integration.ts
npx tsx scripts/analyze-bug.ts BBT-1
```

## 📁 Output Files

| File | Description |
|------|-------------|
| `jira-data/BBT-1_bug_details.json` | Complete structured data |
| `jira-data/BBT-1_bug_details.md` | Human-readable format |
| `jira-data/BBT-1_analysis.json` | Analysis insights |

## 🔧 Environment Variables

```bash
JIRA_HOST=presidio-ppe.atlassian.net
JIRA_USERNAME=your-email@example.com
JIRA_API_TOKEN=your-api-token
```

Or:

```bash
JIRA_HOST=presidio-ppe.atlassian.net
JIRA_PERSONAL_ACCESS_TOKEN=your-pat-token
```

## 📚 Documentation

| Guide | Purpose |
|-------|---------|
| `JIRA_README.md` | Main index |
| `BBT-1_QUICK_START.md` | BBT-1 guide |
| `JIRA_INTEGRATION_GUIDE.md` | Complete guide |
| `scripts/README.md` | Script docs |

## 🔗 Get API Token

Visit: https://id.atlassian.com/manage-profile/security/api-tokens

## ❓ Troubleshooting

### Connection Error
```bash
# Verify credentials
echo $JIRA_HOST
echo $JIRA_USERNAME
```

### Script Error
```bash
# Use tsx instead of ts-node
npx tsx scripts/fetch-jira-ticket.ts BBT-1
```

### Permission Error
- Check JIRA access
- Verify ticket ID
- Check token expiry

## ✅ Workflow

1. Fetch bug: `./scripts/fetch-jira.sh BBT-1`
2. Analyze: `npx tsx scripts/analyze-bug.ts BBT-1`
3. Review: `cat jira-data/BBT-1_bug_details.md`
4. Implement fix
5. Update JIRA

## 📊 What You Get

✅ Bug description  
✅ Reproduction steps  
✅ Expected behavior  
✅ Actual behavior  
✅ Components  
✅ Attachments  
✅ Comments  
✅ Analysis  
✅ Test strategy  
✅ Suggestions  

---

**Ready?** → `./scripts/fetch-jira.sh BBT-1`
