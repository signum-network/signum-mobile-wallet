/**
 * Limits how many tasks run at once. A task gets started as soon as a slot is free.
 * @returns a function that takes a task, and returns another one to free its slot, or to give up waiting
 */
export function createSlots(max: number) {
    let used = 0;
    const waiting: (() => void)[] = [];

    return (run: () => void) => {
        let state: "waiting" | "running" | "done" = "waiting";

        const begin = () => {
            state = "running";
            used++;
            run();
        };

        if (used < max) begin();
        else waiting.push(begin);

        return () => {
            if (state === "running") {
                used--;
                waiting.shift()?.();
            } else if (state === "waiting") {
                waiting.splice(waiting.indexOf(begin), 1);
            }
            state = "done";
        };
    };
}
