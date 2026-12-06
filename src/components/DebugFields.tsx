/** Render engine-owned diagnostics without interpreting or recomputing scores. */
export function DebugFields({ data }: { data: Record<string, unknown> }) {
  return (
    <dl className="debug__fields">
      {Object.entries(data).map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>
            {typeof value === 'object' && value !== null ? (
              <pre>{JSON.stringify(value, null, 2)}</pre>
            ) : (
              String(value)
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
