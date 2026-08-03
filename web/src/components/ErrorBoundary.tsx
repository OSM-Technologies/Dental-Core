import { Component, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props { children: ReactNode; }
interface State { hasError: boolean; error: Error | null; }

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-svh items-center justify-center bg-background p-4">
          <div className="text-center">
            <AlertTriangle className="size-12 text-destructive mx-auto mb-4" />
            <h1 className="text-xl font-bold text-foreground mb-2">Ocurrió un error</h1>
            <p className="text-sm text-muted-foreground mb-4">
              No pudimos completar la operación. Intenta nuevamente.
            </p>
            <Button variant="link" onClick={() => { this.setState({ hasError: false, error: null }); window.location.href = '/login'; }}>
              Volver al inicio de sesión
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
