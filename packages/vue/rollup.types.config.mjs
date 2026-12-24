import { dts } from 'rollup-plugin-dts';

export default {
  input: { index: 'dist/types/index.d.ts', vite: 'dist/types/vite.d.ts' },
  output: {
    dir: 'dist',
    entryFileNames: '[name].d.ts',
    format: 'es',
    sourcemap: true,
  },
  plugins: [dts({ tsconfig: './tsconfig.build.json', sourcemap: true })],
};
