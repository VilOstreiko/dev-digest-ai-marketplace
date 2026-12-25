import { isValidElement, type ComponentProps } from 'react';
import ReactMarkdown, { defaultUrlTransform, type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Diagram } from './Diagram';
import styles from './Markdown.module.css';

interface MarkdownNode {
  type: string;
  value?: string;
  children?: MarkdownNode[];
}

interface Props {
  text: string;
  sourceUrl?: string;
}

function removeComments() {
  const clean = (node: MarkdownNode) => {
    node.children = node.children?.filter(
      ({ type, value }) => type !== 'html' || !value?.trimStart().startsWith('<!--'),
    );
    node.children?.forEach(clean);
  };
  return clean;
}

function toPreview({ node: _, ...props }: ComponentProps<'pre'> & { node?: unknown }) {
  const { children } = props;
  if (isValidElement<ComponentProps<'code'>>(children) && children.props.className === 'language-mermaid') {
    return <Diagram text={String(children.props.children).trim()} />;
  }
  return <pre tabIndex={0} {...props} />;
}

function toTable({ node: _, ...props }: ComponentProps<'table'> & { node?: unknown }) {
  return (
    <div className={styles.table} tabIndex={0} role="region" aria-label="Table">
      <table {...props} />
    </div>
  );
}

function toImage({ node: _, alt = '', ...props }: ComponentProps<'img'> & { node?: unknown }) {
  return props.src ? <img alt={alt} loading="lazy" referrerPolicy="no-referrer" {...props} /> : alt;
}

function toLink({ node: _, children, ...props }: ComponentProps<'a'> & { node?: unknown }) {
  return props.href ? <a {...props}>{children}</a> : children;
}

function toCheckbox({ node: _, ...props }: ComponentProps<'input'> & { node?: unknown }) {
  return <input aria-label={props.checked ? 'Done' : 'Not done'} {...props} />;
}

const components: Components = {
  a: toLink,
  h1: 'h3',
  h2: 'h4',
  h3: 'h5',
  h4: 'h6',
  h5: 'h6',
  pre: toPreview,
  table: toTable,
  img: toImage,
  input: toCheckbox,
};

function resolveUrl(url: string, attribute: string, sourceUrl?: string): string {
  const safe = defaultUrlTransform(url);
  if (!safe || !sourceUrl || URL.canParse(safe)) return safe;
  const base = safe.startsWith('/') ? sourceUrl.replace(/(\/blob\/[^/]+\/).*/, '$1') : sourceUrl;
  const resolved = new URL(safe.replace(/^\/+/, ''), base).href;
  return attribute === 'src'
    ? resolved.replace(
        /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\//,
        'https://raw.githubusercontent.com/$1/',
      )
    : resolved;
}

export default function Markdown({ text, sourceUrl }: Props) {
  return (
    <div className={styles.markdown}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, removeComments]}
        components={components}
        urlTransform={(url, attribute) => resolveUrl(url, attribute, sourceUrl)}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
