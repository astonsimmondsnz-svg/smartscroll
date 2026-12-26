import { Component, type ReactNode } from 'react';
/** If something breaks, shows a way back instead of a blank screen. */
export class Oops extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <div className="app"><div className="slide endlist"><p>Something went wrong. Your likes and saved posts are safe.</p><button className="btn" onClick={() => location.reload()}>Open it again</button></div></div> : this.props.children; }
}
