import type { Entry } from '../types';

type ContentNode = { type?: string; text?: string; attrs?: Record<string, string>; content?: ContentNode[] };

export function EntryContent({ entry }: { entry: Entry }) {
  const content = entry.content as unknown as ContentNode;
  if (!content?.content?.length) return <>{entry.text}</>;
  return <>{content.content.map((node, index) => <ContentNodeView key={`${node.type}-${index}`} node={node} />)}</>;
}

function ContentNodeView({ node }: { node: ContentNode }) {
  if (node.type === 'text') return <>{node.text}</>;
  if (node.type === 'tag') return <span className="entry-tag" title={node.attrs?.kind ?? 'tag'}>{tagIcon(node.attrs?.kind)} {tagLabel(node.attrs)}</span>;
  if (node.type === 'hardBreak') return <br />;
  return <>{node.content?.map((child, index) => <ContentNodeView key={`${child.type}-${index}`} node={child} />)}{node.type === 'paragraph' && <>{' '}</>}</>;
}

function tagIcon(kind?: string): string { return kind === 'ubicacion' ? '⌖' : kind === 'tiempo' ? '◷' : '◆'; }

function tagLabel(attrs?: Record<string, string>): string {
  if (!attrs) return 'pendiente';
  if (attrs.kind === 'tipo') return attrs.label || 'tipo pendiente';
  if (attrs.kind === 'tiempo') return attrs.iso ? new Date(attrs.iso).toLocaleString('es-CR', { dateStyle: 'short', timeStyle: 'short' }) : 'tiempo pendiente';
  return `${attrs.district || 'ubicación pendiente'}${attrs.area ? ` · ${attrs.area}` : ''}`;
}
