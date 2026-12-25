import { useToast } from '../lib/toast';
import styles from './Toast.module.css';

export function Toast() {
  const message = useToast();
  return (
    <div role="status" className={styles.region}>
      {message && <div className={styles.toast}>{message}</div>}
    </div>
  );
}
