import { QRCodeSVG } from 'qrcode.react';
import styles from '../styles/QRCodeDisplay.module.css';

export default function QRCodeDisplay({ value, size = 256 }) {
  if (!value) {
    return <div className={styles.container}>No QR code data available</div>;
  }

  return (
    <div className={styles.container}>
      <QRCodeSVG value={value} size={size} />
    </div>
  );
}

