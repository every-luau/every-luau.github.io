// Turns each code block into `<CodeAtRender code lang title />`, which Shiki highlights when the
// page renders (see components/code.tsx) instead of when the MDX compiles. Highlighted at compile
// time, every token is a JSX element in the compiled page: Clock compiled to 1.3 MB of JS, the
// site to 46 MB, and the dev server held several GB of memory to compile and keep it all.

// The few hast fields read here, so the plugin needs no types package.
interface Node {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
  value?: string;
  data?: { meta?: string | null };
}

function textOf(node: Node): string {
  if (node.type === 'text') return node.value ?? '';
  return (node.children ?? []).map(textOf).join('');
}

function attribute(name: string, value: string) {
  return { type: 'mdxJsxAttribute', name, value };
}

// The language comes from the `language-*` class of the code element, the title from the
// `title="..."` meta after the language, like ```lua title="basic.luau".
function replace(node: Node): Node {
  const code =
    node.type === 'element' && node.tagName === 'pre'
      ? node.children?.find((child) => child.type === 'element' && child.tagName === 'code')
      : undefined;

  if (code) {
    const classes = code.properties?.className;
    const lang = Array.isArray(classes)
      ? classes.map(String).find((name) => name.startsWith('language-'))?.slice('language-'.length)
      : undefined;
    const title = /title="([^"]*)"/.exec(code.data?.meta ?? '')?.[1];

    // mdast-util-to-hast ends every code block with a newline, which the highlighted block would
    // show as an empty last line.
    const attributes = [attribute('code', textOf(code).replace(/\n$/, ''))];
    if (lang) attributes.push(attribute('lang', lang));
    if (title) attributes.push(attribute('title', title));
    return { type: 'mdxJsxFlowElement', name: 'CodeAtRender', attributes, children: [] } as Node;
  }

  if (node.children) node.children = node.children.map(replace);
  return node;
}

export function rehypeCodeAtRender() {
  return (tree: Node) => {
    replace(tree);
  };
}
