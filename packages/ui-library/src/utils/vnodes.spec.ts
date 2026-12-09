import { describe, expect, it } from 'vitest';
import { createCommentVNode, createTextVNode, Fragment, h } from 'vue';
import { flattenVNodes, hasVNodeContent } from '@/utils/vnodes';

describe('utils/vnodes', () => {
  it('should flatten fragments and drop comments and whitespace text', () => {
    const nodes = [
      createCommentVNode('v-if'),
      createTextVNode('  '),
      h(Fragment, [h('span', 'a'), createCommentVNode('v-if'), h('span', 'b')]),
      createTextVNode('text'),
    ];

    expect(flattenVNodes(nodes).map(node => node.children)).toEqual(['a', 'b', 'text']);
  });

  it('should report content only when something renders', () => {
    expect(hasVNodeContent(undefined)).toBe(false);
    expect(hasVNodeContent([createCommentVNode('v-if'), h(Fragment, [createTextVNode(' ')])])).toBe(false);
    expect(hasVNodeContent([h(Fragment, [h('div')])])).toBe(true);
  });
});
