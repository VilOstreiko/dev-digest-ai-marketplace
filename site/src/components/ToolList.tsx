import styles from './detail.module.css';

export function ToolList({ tools }: { tools: string[] }) {
  return (
    <ul className={styles.tools}>
      {tools.map((tool, index) => (
        <li key={index}>{tool}</li>
      ))}
    </ul>
  );
}
