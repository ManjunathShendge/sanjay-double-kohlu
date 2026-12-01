// Configuration for the Sanity CLI (npx sanity ...), such as schema extraction and TypeGen.
import { defineCliConfig } from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  },
  // `npm run typegen` turns the schema and every defineQuery() into TypeScript types.
  typegen: {
    path: './src/**/*.{ts,tsx}',
    schema: './src/sanity/extract.json',
    generates: './src/sanity/types.ts',
  },
})
