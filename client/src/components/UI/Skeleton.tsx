import styles from './Skeleton.module.css';

interface SkeletonProps {
  width?: string;
  height?: string;
  borderRadius?: string;
  className?: string;
}

export const Skeleton = ({
  width = '100%',
  height = '20px',
  borderRadius = '4px',
  className = ''
}: SkeletonProps) => {
  return (
    <div
      className={`${styles.skeleton} ${className}`}
      style={{ width, height, borderRadius }}
    />
  );
};

export const SubscriptionCardSkeleton = () => {
  return (
    <div className={styles.cardSkeleton}>
      <Skeleton width="60px" height="60px" borderRadius="12px" />
      <div className={styles.cardSkeletonInfo}>
        <Skeleton width="60%" height="18px" />
        <Skeleton width="40%" height="14px" />
      </div>
      <Skeleton width="80px" height="24px" />
    </div>
  );
};
