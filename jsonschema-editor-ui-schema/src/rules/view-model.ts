export type ViewModelListener = () => void;

/** Base for framework-independent view models with an immutable state snapshot. */
export abstract class ViewModel<S> {
  private snapshot!: S;
  private readonly listeners = new Set<ViewModelListener>();

  get state(): S {
    return this.snapshot;
  }

  readonly getState = (): S => this.snapshot;

  readonly subscribe = (listener: ViewModelListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  protected setState(next: S): void {
    if (next === this.snapshot) return;
    this.snapshot = next;
    for (const listener of [...this.listeners]) listener();
  }
}
