import { defineConfig } from 'vite'

export default defineConfig({
  appType: 'mpa',
  base: './',
  build: {
    rolldownOptions: {
      input: ['index.html', 'proposal/index.html'],
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core\.js$/ },
            { name: 'three-renderer', test: /three\.module\.js$/ },
          ],
        },
      },
    },
  },
})
