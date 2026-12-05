export type AvailabilityResponse = {
  barberId:number,
  date: string,
  workingDay: boolean,
  onVacation: boolean,
  complete: boolean,
  availableSlots: string[]
}
