export function TitleCard({ onBegin }: { onBegin: () => void }) {
  return (
    <section className="title">
      <h1>Last Light</h1>
      <p className="pitch">Five places keep this village alive. The people who run them will tell you everything is fine.</p>
      <p>They do whatever pays them best. Decide what to pay for, work out how they will cheat, and keep the village alive for 30 days.</p>
      <button className="primary" autoFocus onClick={onBegin}>Become mayor</button>
      <small>No dice, only sums. Everyone gets the same village today.</small>
    </section>
  );
}
