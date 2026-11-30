export function TerminalWindowControls() {
  return (
    <span className="ui-terminal-surface__window-controls" aria-hidden="true">
      <span className="ui-terminal-surface__window-light ui-terminal-surface__window-light--close" />
      <span className="ui-terminal-surface__window-light ui-terminal-surface__window-light--minimize" />
      <span className="ui-terminal-surface__window-light ui-terminal-surface__window-light--maximize" />
    </span>
  );
}
