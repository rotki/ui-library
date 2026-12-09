import { Comment, Fragment, Text, type VNode } from 'vue';

/**
 * The vnodes a slot renders, with fragments flattened and comments (a false `v-if`) and
 * whitespace-only text left out.
 */
export function flattenVNodes(nodes: VNode[] | undefined): VNode[] {
  if (!nodes)
    return [];
  const out: VNode[] = [];
  for (const node of nodes) {
    if (node.type === Comment)
      continue;
    if (node.type === Text && typeof node.children === 'string' && node.children.trim() === '')
      continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      const inner = node.children.filter((child): child is VNode => typeof child === 'object' && child !== null && 'type' in child);
      out.push(...flattenVNodes(inner));
      continue;
    }
    out.push(node);
  }
  return out;
}

/**
 * Whether a slot renders anything: `false` for a missing slot and for one whose content is
 * all behind a false `v-if`, so a wrapper row around it can be left out.
 */
export function hasVNodeContent(nodes: VNode[] | undefined): boolean {
  return flattenVNodes(nodes).length > 0;
}
