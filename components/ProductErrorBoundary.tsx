import { useEffect } from 'react';
import { ErrorBoundary as RouterBoundary, type ErrorBoundaryProps } from 'expo-router';
import { reportOperation } from '@/lib/productAnalytics';
export function ProductErrorBoundary(props: ErrorBoundaryProps) {
  useEffect(() => reportOperation('render', false), [props.error]);
  return <RouterBoundary {...props} />;
}
