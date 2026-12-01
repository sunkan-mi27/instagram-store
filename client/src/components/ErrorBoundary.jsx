import { Component } from "react";

// Catches a crash anywhere in the app and shows a friendly screen instead of a blank page.
export default class ErrorBoundary extends Component {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center text-ivory">
        <h1 className="font-display text-3xl font-bold">
          Something went wrong
        </h1>
        <p className="mt-3 text-ivory/70">
          Please refresh the page. If it keeps happening, try again in a few
          minutes.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-6 rounded-full border border-white/20 px-6 py-3"
        >
          Refresh
        </button>
      </main>
    );
  }
}
