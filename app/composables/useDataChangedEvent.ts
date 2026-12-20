import { useEventBus, type EventBusKey } from "@vueuse/core";

export type DataChangedEntity = "movie" | "serie" | "music" | "collection";

const dataChangedKey: EventBusKey<DataChangedEntity> = Symbol("data-changed");

/**
 * Global bus emitted after an entity is created or updated, so mounted lists can refresh.
 * Listeners registered with `on()` inside a component setup are removed on unmount.
 */
export const useDataChangedEvent = () => useEventBus(dataChangedKey);
