import { highlight } from 'fumadocs-core/highlight';
import { transformerIcon } from 'fumadocs-core/mdx-plugins/transformer-icon';
import { CodeBlock, Pre } from 'fumadocs-ui/components/codeblock';

// A code block of the docs, highlighted on the server when its page renders: the MDX only keeps
// the text (see lib/rehype-code-at-render.ts). The static export renders every page, so the
// built site gets the same highlighted HTML as before. It looks like the blocks Fumadocs
// highlights at compile time: same themes, the icon of the language, the title above.
export async function CodeAtRender({ code, lang = 'plaintext', title }: { code: string; lang?: string; title?: string }) {
  return highlight(code, {
    lang,
    fallbackLanguage: 'plaintext',
    themes: { light: 'github-light', dark: 'github-dark' },
    defaultColor: false,
    transformers: [transformerIcon()],
    components: {
      pre: (props) => (
        <CodeBlock {...props} title={title}>
          <Pre>{props.children}</Pre>
        </CodeBlock>
      ),
    },
  });
}
