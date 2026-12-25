import styles from './CommandBlock.module.css';
import { CopyButton } from './CopyButton';

interface Props {
  command: string;
  prompt?: '>' | '$';
  copy?: string | false;
  describe?: string;
}

export function CommandBlock({ command, prompt, copy = 'Copy', describe }: Props) {
  return (
    <div className={styles.row}>
      <div className={styles.block}>
        {command.split('\n').map((line, index) => (
          <div key={index} className={styles.line}>
            {prompt && (
              <span className={styles.prompt} aria-hidden="true">
                {prompt}
              </span>
            )}
            <code>{line}</code>
          </div>
        ))}
      </div>
      {copy && (
        <CopyButton className={styles.copy} text={command} label={copy} describe={describe} />
      )}
    </div>
  );
}
