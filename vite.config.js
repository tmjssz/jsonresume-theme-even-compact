import dts from 'unplugin-dts/vite'
import { defineConfig } from 'vite'
import { viteStaticCopy } from 'vite-plugin-static-copy'
import pkg from './package.json' with { type: 'json' }

export default defineConfig(({ mode }) => {
  return {
    build: {
      copyPublicDir: false,
      lib: {
        entry: './index.js',
        fileName: 'index',
        formats: ['es', 'cjs', 'umd'],
        name: 'jsonresumeThemeEven',
      },
      rollupOptions: {
        // @rbardini/html only exports an ESM entry, so bundle it for CommonJS consumers.
        external: [...Object.keys(pkg.dependencies).filter(name => name !== '@rbardini/html'), /^node:.*/],
      },
      target: 'esnext',
    },
    plugins: [
      dts(),
      viteStaticCopy({
        targets: [
          { src: './schema.d.ts', dest: '.' },
          { src: 'assets/LICENSE-icons', dest: '.', rename: { stripBase: true } },
          {
            src: 'node_modules/@rbardini/html/LICENSE',
            dest: '.',
            rename: { name: 'LICENSE-html', stripBase: true },
          },
        ],
      }),
    ],
    test: {
      clearMocks: true,
      css: { include: /page\.css/ },
    },
  }
})
