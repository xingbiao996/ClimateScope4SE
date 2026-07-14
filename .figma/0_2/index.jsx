import React from 'react';

import styles from './index.module.scss';

const Component = () => {
  return (
    <div className={styles.frame4}>
      <img src="../image/mrham36s-drdekdg.svg" className={styles.resizeBox} />
      <div className={styles.contend2}>
        <div className={styles.contend}>
          <div className={styles.pageHeader}>
            <div className={styles.headWrapper}>
              <img
                src="../image/mrham36s-hbe6tt9.svg"
                className={styles.textTitle}
              />
              <img src="../image/mrham36s-stslmwa.svg" className={styles.frame} />
            </div>
          </div>
          <div className={styles.resizeBox2}>
            <div className={styles.resizeTriggers2}>
              <div className={styles.resizeTriggers} />
              <img
                src="../image/mrham36s-n4lwt4d.svg"
                className={styles.generalDragDot}
              />
            </div>
            <div className={styles.frame2}>
              <img src="../image/mrham36s-g3bjs27.svg" className={styles.card} />
              <img src="../image/mrham36s-c71wyux.svg" className={styles.card2} />
            </div>
          </div>
        </div>
        <img src="../image/mrham36s-fj1yh4q.svg" className={styles.frame3} />
      </div>
    </div>
  );
}

export default Component;
