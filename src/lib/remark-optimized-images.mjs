// MDX treats literal <img> tags separately from Markdown images. Route both
// through the shared component without changing the author's content files.
export default function remarkOptimizedImages() {
  return (tree) => {
    function visit(node) {
      if ((node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') && node.name === 'img') {
        node.name = 'OptimizedImage';
      }
      if (Array.isArray(node.children)) node.children.forEach(visit);
    }
    visit(tree);
  };
}
