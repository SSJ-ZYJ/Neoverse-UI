import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import type { Plugin } from 'vite';
import { parse } from 'vue/compiler-sfc';
import parity from '../../../contracts/framework-parity.json' with { type: 'json' };

/** Public documentation rows for a single catalogue component. */
export interface ComponentReference {
  rows: {
    name: string;
    react: string | undefined;
    type: string;
    required: boolean;
    value: string | undefined;
  }[];
  events: string[];
  callbacks: string[];
  content: { slot: string; prop: string | undefined }[];
}

const packages = fileURLToPath(new URL('../../../packages/', import.meta.url));
const vue = resolve(packages, 'vue/src/index.ts');
const react = resolve(packages, 'react/src/index.tsx');
const tokens = resolve(packages, 'tokens/src/index.ts');

function vueBindings(file: string) {
  const { descriptor } = parse(readFileSync(file, 'utf8'), { filename: file });
  const script = ts.createSourceFile(
    file,
    descriptor.scriptSetup?.content ?? '',
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const defaults = new Map<string, string>();
  const events: string[] = [];
  for (const statement of script.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const { initializer } of statement.declarationList.declarations) {
      if (!initializer || !ts.isCallExpression(initializer)) continue;
      const macro = initializer.expression.getText();
      const values = initializer.arguments[1];
      if (macro === 'withDefaults' && values && ts.isObjectLiteralExpression(values)) {
        for (const field of values.properties) {
          if (!ts.isPropertyAssignment(field)) continue;
          const value = field.initializer;
          defaults.set(
            field.name.getText(),
            (ts.isArrowFunction(value) ? value.body : value).getText(),
          );
        }
      }
      const emits = initializer.typeArguments?.[0];
      if (macro === 'defineEmits' && emits && ts.isTypeLiteralNode(emits)) {
        for (const event of emits.members) {
          if (event.name) events.push(event.name.getText().replaceAll("'", ''));
        }
      }
    }
  }
  const template = descriptor.template?.content ?? '';
  const slots = new Set(
    Array.from(
      template.matchAll(/<slot\b([^>]*)>/g),
      ([, attrs]) => attrs?.match(/\sname=['"]([\w-]+)['"]/)?.[1] ?? 'default',
    ),
  );
  return { defaults, events, slots };
}

function propType(checker: ts.TypeChecker, prop: ts.Symbol) {
  const declaration = prop.valueDeclaration;
  const node = declaration && ts.isPropertySignature(declaration) && declaration.type;
  const type = node ? checker.getTypeFromTypeNode(node) : checker.getTypeOfSymbol(prop);
  const members = type.isUnion()
    ? type.types.filter((part) => !(part.flags & ts.TypeFlags.Undefined))
    : [type];
  if (members.every((part) => part.isStringLiteral() || part.isNumberLiteral())) {
    // The checker interns unions, so its member order can differ from the declared size scale.
    const alias = type.aliasSymbol?.declarations?.[0];
    const source = alias && ts.isTypeAliasDeclaration(alias) ? alias.type : node;
    if (source && ts.isUnionTypeNode(source) && source.types.every(ts.isLiteralTypeNode)) {
      return source.types.map((part) => part.getText()).join(' | ');
    }
    return members
      .map((part) =>
        checker.typeToString(
          part,
          undefined,
          ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType,
        ),
      )
      .join(' | ');
  }
  if (node) {
    return node
      .getText()
      .replace(/\s*\|\s*undefined$/, '')
      .replace(/\s+/g, ' ');
  }
  return checker.typeToString(type);
}

/** Resolve the shared contract at build time, without shipping a compiler to readers. */
function componentReference(watch: (file: string) => void): Record<string, ComponentReference> {
  const program = ts.createProgram([vue, react], {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    types: [],
    paths: { '@neoverse-ui/tokens': [tokens] },
  });
  const checker = program.getTypeChecker();
  function exportsOf(file: string) {
    const source = program.getSourceFile(file);
    const module = source && checker.getSymbolAtLocation(source);
    if (!module) throw new Error(`Missing public module: ${file}`);
    return new Map(checker.getExportsOfModule(module).map((symbol) => [symbol.name, symbol]));
  }
  const vueExports = exportsOf(vue);
  const reactExports = exportsOf(react);
  for (const source of program.getSourceFiles()) {
    if (!source.isDeclarationFile && !source.fileName.includes('/node_modules/'))
      watch(source.fileName);
  }
  return Object.fromEntries(
    parity.components.map((contract) => {
      const { name, vueType, reactType, props, aliases, slots } = contract;
      const component = vueExports.get(name)?.declarations?.[0];
      const module = component?.parent.parent;
      const path = module && ts.isExportDeclaration(module) && module.moduleSpecifier;
      const inputs = vueExports.get(vueType);
      const outputs = reactExports.get(reactType);
      if (!path || !ts.isStringLiteral(path) || !inputs || !outputs)
        throw new Error(`Incomplete API for ${name}`);
      const file = resolve(dirname(vue), path.text);
      watch(file);
      const bindings = vueBindings(file);
      const vueProps = checker.getDeclaredTypeOfSymbol(inputs);
      const reactProps = checker.getDeclaredTypeOfSymbol(outputs);
      const rows = [...props.map((key) => [key, key]), ...Object.values(aliases ?? {})].map(
        ([key, reactKey]) => {
          const prop = key && vueProps.getProperty(key);
          if (!key || !prop) throw new Error(`Missing ${name}.${key}`);
          return {
            name: key,
            react: key !== reactKey ? reactKey : undefined,
            type: propType(checker, prop),
            required: !(prop.flags & ts.SymbolFlags.Optional),
            value: bindings.defaults.get(key),
          };
        },
      );
      const callbacks = reactProps
        .getProperties()
        .filter(
          (prop) =>
            /^on[A-Z]/.test(prop.name) &&
            prop.declarations?.some((node) => !node.getSourceFile().isDeclarationFile),
        )
        .map((prop) => prop.name);
      // Native text fields and disclosures inherit their callbacks from the host element.
      if (!callbacks.length) {
        if (bindings.events.includes('update:modelValue') && reactProps.getProperty('onChange')) {
          callbacks.push('onChange');
        }
        if (bindings.events.includes('toggle') && reactProps.getProperty('onToggle')) {
          callbacks.push('onToggle');
        }
      }
      const mapping: Record<string, string> = slots ?? {};
      const content = Array.from(bindings.slots, (slot) => {
        const renderer = `render${slot.charAt(0).toUpperCase()}${slot.slice(1)}`;
        const prop =
          mapping[slot] ??
          (slot === 'default'
            ? 'children'
            : (reactProps.getProperty(slot) ?? reactProps.getProperty(renderer))?.name);
        return { slot, prop };
      });
      return [name, { rows, events: bindings.events, callbacks, content }];
    }),
  );
}

/** Publish only the API metadata used by the component pages. */
export function componentApi(): Plugin {
  const id = 'virtual:component-api';
  return {
    name: 'playground-component-api',
    resolveId(source) {
      if (source === id) return `\0${id}`;
    },
    load(source) {
      if (source !== `\0${id}`) return;
      const api = componentReference((file) => this.addWatchFile(file));
      return `export default ${JSON.stringify(api)}`;
    },
  };
}
