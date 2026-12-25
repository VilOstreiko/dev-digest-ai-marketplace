import { useEffect, useId, useState } from 'react';
import styles from './Diagram.module.css';

const SMALLEST_READABLE_WIDTH = 600;

interface Drawing {
  svg: string;
  width: number;
}

async function draw(id: string, text: string): Promise<Drawing> {
  const { default: mermaid } = await import('mermaid');
  const { svg, width } = await mermaid.render(id, text, {
    config: {
      theme: 'base',
      fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
      themeVariables: { fontSize: '14px' },
    },
  });
  return { svg: svg.replace('<svg ', '<svg aria-label="Diagram" '), width };
}

function showMiddle(canvas: HTMLElement | null) {
  if (canvas) canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2;
}

export function Diagram({ text }: { text: string }) {
  const id = useId();
  const [drawing, setDrawing] = useState<Drawing>();

  useEffect(() => {
    let current = true;
    setDrawing(undefined);
    draw(id, text).then(
      (result) => current && setDrawing(result),
      (error) => console.warn('The diagram is shown as text.', error),
    );
    return () => {
      current = false;
    };
  }, [id, text]);

  const source = (
    <pre tabIndex={0}>
      <code>{text}</code>
    </pre>
  );
  if (!drawing) return source;
  return (
    <div className={styles.diagram}>
      <div
        ref={showMiddle}
        className={styles.canvas}
        tabIndex={0}
        role="region"
        aria-label="Diagram"
      >
        <div
          style={{ minWidth: Math.min(drawing.width, SMALLEST_READABLE_WIDTH) }}
          dangerouslySetInnerHTML={{ __html: drawing.svg }}
        />
      </div>
      <details>
        <summary>Diagram source</summary>
        {source}
      </details>
    </div>
  );
}
