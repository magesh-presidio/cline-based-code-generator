#!/bin/bash

# JIRA Ticket Fetcher Shell Script
# Wrapper for the TypeScript fetch-jira-ticket script

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_error() {
    echo -e "${RED}Error: $1${NC}" >&2
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}ℹ $1${NC}"
}

# Check if ticket ID is provided
if [ -z "$1" ]; then
    print_error "Please provide a JIRA ticket ID"
    echo "Usage: ./scripts/fetch-jira.sh <TICKET_ID>"
    echo "Example: ./scripts/fetch-jira.sh BBT-1"
    exit 1
fi

TICKET_ID="$1"

# Check if required environment variables are set
if [ -z "$JIRA_HOST" ]; then
    print_error "JIRA_HOST environment variable is not set"
    echo ""
    echo "Please set the required environment variables:"
    echo "  export JIRA_HOST=\"presidio-ppe.atlassian.net\""
    echo "  export JIRA_USERNAME=\"your-email@example.com\""
    echo "  export JIRA_API_TOKEN=\"your-api-token\""
    echo ""
    echo "Or use a Personal Access Token:"
    echo "  export JIRA_HOST=\"presidio-ppe.atlassian.net\""
    echo "  export JIRA_PERSONAL_ACCESS_TOKEN=\"your-token\""
    exit 1
fi

if [ -z "$JIRA_API_TOKEN" ] && [ -z "$JIRA_PERSONAL_ACCESS_TOKEN" ]; then
    print_error "Either JIRA_API_TOKEN or JIRA_PERSONAL_ACCESS_TOKEN must be set"
    exit 1
fi

# Check if ts-node is available
if ! command -v ts-node &> /dev/null && ! command -v npx &> /dev/null; then
    print_error "Neither ts-node nor npx is available"
    echo "Please install ts-node: npm install -g ts-node"
    echo "Or use npx which comes with npm"
    exit 1
fi

print_info "Fetching JIRA ticket: $TICKET_ID"
print_info "JIRA Host: $JIRA_HOST"

# Run the TypeScript script
if command -v ts-node &> /dev/null; then
    ts-node scripts/fetch-jira-ticket.ts "$TICKET_ID"
else
    npx ts-node scripts/fetch-jira-ticket.ts "$TICKET_ID"
fi

# Check if successful
if [ $? -eq 0 ]; then
    print_success "Successfully fetched ticket $TICKET_ID"
    print_info "Check the jira-data directory for the output files"
else
    print_error "Failed to fetch ticket $TICKET_ID"
    exit 1
fi
