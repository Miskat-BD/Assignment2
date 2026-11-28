import type { IEvent } from "./events.interface";

const createEventIntoDB = async (payload: IEvent) => {
    const { title, description, category, date, location, total_seats, price } = payload
}

export const eventService = {
    createEventIntoDB
}