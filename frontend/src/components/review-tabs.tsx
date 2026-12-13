"use client";

import { KeyboardEvent, ReactNode, useRef } from "react";

export interface ReviewTab {
  id: string;
  label: string;
  count?: number;
}

interface ReviewTabsProps {
  tabs: ReviewTab[];
  selected: string;
  onSelect: (id: string) => void;
  children: ReactNode;
}

export function ReviewTabs({ tabs, selected, onSelect, children }: ReviewTabsProps) {
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((tab) => tab.id === selected);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    onSelect(tabs[next].id);
    buttons.current[tabs[next].id]?.focus();
  }

  return (
    <>
      <div aria-label="Review sections" className="tabList" onKeyDown={handleKeyDown} role="tablist">
        {tabs.map((tab) => (
          <button
            aria-controls={`panel-${tab.id}`}
            aria-selected={tab.id === selected}
            className="tab"
            id={`tab-${tab.id}`}
            key={tab.id}
            onClick={() => onSelect(tab.id)}
            ref={(element) => {
              buttons.current[tab.id] = element;
            }}
            role="tab"
            tabIndex={tab.id === selected ? 0 : -1}
            type="button"
          >
            {tab.label}
            {tab.count !== undefined && <span className="tabCount">{tab.count}</span>}
          </button>
        ))}
      </div>
      <div
        aria-labelledby={`tab-${selected}`}
        className="tabPanel"
        id={`panel-${selected}`}
        role="tabpanel"
        tabIndex={0}
      >
        {children}
      </div>
    </>
  );
}
