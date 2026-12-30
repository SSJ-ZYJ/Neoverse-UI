import ts from 'typescript';
import { compileScript, compileStyle, parse } from 'vue/compiler-sfc';
import type { Adapter } from '../usage/example-route';

function compileVue(source: string) {
  const filename = 'App.vue';
  // Only one example owns the frame. A stable scope also keeps style edits out of the JS.
  const id = 'data-v-lab';
  const { descriptor, errors } = parse(source, { filename });
  const error = errors[0];
  if (error) {
    const start = 'loc' in error ? error.loc?.start : undefined;
    if (!start) throw error;
    throw new Error(`${filename}:${start.line}:${start.column}: ${error.message}`);
  }
  if (!descriptor.scriptSetup || !descriptor.template) {
    throw new Error(`${filename}: Expected <script setup> and <template> blocks.`);
  }

  const options = { id, isProd: true };
  const script = compileScript(descriptor, {
    ...options,
    inlineTemplate: true,
    genDefaultAs: '__labComponent',
  });
  const styles = descriptor.styles.map((style) => {
    if (style.src || style.module || (style.lang && style.lang !== 'css')) {
      throw new Error(`${filename}: Use inline CSS in <style> or <style scoped>.`);
    }
    const result = compileStyle({
      ...options,
      filename,
      source: style.content,
      scoped: style.scoped ?? false,
    });
    if (result.errors.length) throw new Error(`${filename}: ${result.errors[0]}`);
    return result.code;
  });
  const scope = descriptor.styles.some((style) => style.scoped)
    ? `__labComponent.__scopeId = '${id}';\n`
    : '';
  return {
    code: `${script.content}\n${scope}export default __labComponent;`,
    css: styles.join('\n'),
  };
}

/** Compile a single example for the isolated preview without evaluating its code */
export function compile(source: string, adapter: Adapter): { js: string; css: string } {
  const { code, css } = adapter === 'vue' ? compileVue(source) : { code: source, css: '' };
  const fileName = adapter === 'vue' ? 'App.vue.ts' : 'App.tsx';
  const result = ts.transpileModule(code, {
    fileName,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
    reportDiagnostics: true,
  });
  const error = result.diagnostics?.find((entry) => entry.category === ts.DiagnosticCategory.Error);
  if (error) {
    const point = error.file?.getLineAndCharacterOfPosition(error.start ?? 0);
    const location = point ? `:${point.line + 1}:${point.character + 1}` : '';
    const message = ts.flattenDiagnosticMessageText(error.messageText, '\n');
    throw new Error(`${fileName}${location}: ${message}`);
  }
  return { js: result.outputText, css };
}
