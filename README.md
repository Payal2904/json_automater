# Dynamic Form Config Builder

A full-stack web application for generating JSON configurations for dynamic CPQ forms.

## Features

- 📁 Upload CSV/Excel files with field data
- 🗃️ DB mapping support
- ⚙️ Configure field properties, validations, and computed fields
- 🔍 Live JSON preview with validation
- 💾 Save/Load configurations from localStorage
- 📄 Export JSON configurations

## Setup

1. Install dependencies:
   \`\`\`bash
   npm install
   \`\`\`

2. Run development server:
   \`\`\`bash
   npm run dev
   \`\`\`

3. Build for production:
   \`\`\`bash
   npm run build
   \`\`\`

## Tech Stack

- React 18
- TypeScript
- Zustand (state management)
- React Hook Form
- Zod (validation)
- Tailwind CSS + shadcn/ui
- Framer Motion
- XLSX (Excel parsing)