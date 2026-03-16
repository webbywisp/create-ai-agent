export function generateGitignore(): string {
  return `# Secrets and environment
.env
.env.*
*.secret
secrets/
credentials/

# System files
.DS_Store
Thumbs.db
desktop.ini

# Editor
.vscode/
.idea/
*.swp
*.swo
*~

# Node (if any scripts)
node_modules/
npm-debug.log*

# Python (if any scripts)
__pycache__/
*.pyc
*.pyo
.venv/
venv/

# Logs
*.log
logs/

# Temp files
*.tmp
*.temp
.cache/
`;
}
