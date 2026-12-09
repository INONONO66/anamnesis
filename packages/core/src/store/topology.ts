export interface TopologyRow {
  id: string;
  sessionKey: string;
  record: string;
  previousRecord: string | null;
  timeUtc: string;
  ingestSeq: number;
  version: number | null;
  actual: ({ from: string; key: string | null } | null)[];
}

export const TOPOLOGY_QUERY = `MATCH (e:Element:Episode)
  OPTIONAL MATCH (p)-[l:NEXT_EPISODE]->(e)
  RETURN e.id AS id, e.session_key AS sessionKey, e.origin_record AS record,
    e.topology_previous_record AS previousRecord, e.ingest_seq AS ingestSeq,
    e.topology_version AS version, e.time_utc AS timeUtc,
    collect(CASE WHEN l IS NULL THEN null ELSE {from: p.id, key: l.idem_key} END) AS actual
  ORDER BY sessionKey, timeUtc, ingestSeq`;

/** Derive expectations independently of the cache, retaining explicit-parent
 * semantics as observed at admission (later source revisions are not parents).
 */
export function topologyExpectations(rows: TopologyRow[]): (TopologyRow & { parents: string[] })[] {
  const records = new Map<string, TopologyRow[]>();
  for (const row of rows) {
    const key = JSON.stringify([row.sessionKey, row.record]);
    const bucket = records.get(key) ?? [];
    bucket.push(row);
    records.set(key, bucket);
  }
  const previousBySession = new Map<string, string>();
  return rows.map((row) => {
    const previous = previousBySession.get(row.sessionKey);
    const parents = row.previousRecord === null
      ? previous === undefined ? [] : [previous]
      : (records.get(JSON.stringify([row.sessionKey, row.previousRecord])) ?? [])
        .filter((parent) => parent.ingestSeq < row.ingestSeq).map((parent) => parent.id);
    previousBySession.set(row.sessionKey, row.id);
    return { ...row, parents };
  });
}
