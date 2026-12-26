"use client";

import { memo } from "react";
import { Wordmark } from "./Brand";

function LoadingScreenComponent() {
  return (
    <div className="flex items-center justify-center min-h-screen" role="status">
      <div className="flex flex-col items-center gap-8">
        <Wordmark className="h-14" />
        <div className="loadbar" />
        <div className="text-muted text-sm">Loading challenges</div>
      </div>
    </div>
  );
}

export default memo(LoadingScreenComponent);
