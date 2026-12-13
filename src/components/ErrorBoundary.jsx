import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Something went wrong rendering this view.",
    };
  }

  componentDidCatch(error, info) {
    console.error("UI ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[240px] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md shadow-sm p-6 text-center space-y-3">
            <h2 className="text-base font-semibold text-[#0F172A]">
              Unable to load this section
            </h2>
            <p className="text-xs text-[#DC2626] break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: "" });
                if (this.props.onReset) this.props.onReset();
              }}
              className="h-9 px-5 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium shadow-sm"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
