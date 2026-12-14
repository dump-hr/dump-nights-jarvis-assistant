import { AppRoutes } from '@/helpers';
import { Link } from 'react-router-dom';
import styles from './NotFoundPage.module.scss';

export const NotFoundPage = () => {
  return (
    <div className={styles.page}>
      <p className={styles.code}>Error 404</p>
      <h1 className={styles.title} data-text="Signal lost">
        Signal lost
      </h1>
      <p className={styles.text}>
        This sector is not on any map Stark Industries owns. Not even the
        classified ones.
      </p>
      <Link to={AppRoutes.home} className={styles.link}>
        Return to base
      </Link>
    </div>
  );
};
