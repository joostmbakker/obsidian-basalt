# Mermaid smoke fixture

This note exercises Obsidian's real Mermaid renderer with Basalt. Check Reading
view and rendered Live Preview in dark and light modes, including a live theme
switch. Inspect label contrast, edges, note shapes, explicit colors, links, and
the embedded diagrams in [[Mermaid embed host]].

## Flowchart

```mermaid
flowchart TD
  subgraph Intake["Sensor intake and normalization"]
    A["Long sensor label: temperature, pressure, and humidity readings"] --> B{"Is the reading within the configured operating range?"}
    B -->|yes| C["Normalize units and attach capture timestamp"]
    B -->|no| D["Record out-of-range reading for operator review"]
  end
  C --> E["Bounded processing queue"]
  D --> E
  E --> F["Independent consumer stages"]
  F --> G["Downstream report"]
  classDef author fill:#172554,stroke:#f59e0b,color:#fef3c7
  class D author
  click G "https://example.com" "Open the downstream report reference"
```

## Sequence

```mermaid
sequenceDiagram
  autonumber
  participant Sensor as Environmental sensor
  participant Queue as Bounded processing queue
  participant Worker as Independent consumer stage
  Sensor->>Queue: Submit a reading with a deliberately long descriptive label
  Note over Sensor,Queue: The queue remains bounded while a consumer is delayed
  loop Every captured reading
    Queue->>Worker: Deliver normalized reading and timestamp
    activate Worker
    Worker-->>Queue: Acknowledge successful processing
    deactivate Worker
  end
  alt Reading exceeds configured limits
    Worker->>Sensor: Return validation details for review
  else Reading is accepted
    Worker-->>Sensor: Confirm the report was updated
  end
```

## State machine

```mermaid
stateDiagram-v2
  [*] --> WaitingForReading
  WaitingForReading --> Normalizing: sensor publishes a new reading
  Normalizing --> Queued: units and timestamp are attached
  Queued --> Processing: an independent worker is available
  Processing --> NeedsReview: value is outside the configured operating range
  Processing --> Reported: value passes validation
  NeedsReview --> WaitingForReading: operator confirms the correction
  Reported --> WaitingForReading: wait for the next sensor reading
  Reported --> [*]: stop collection
```
