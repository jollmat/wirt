import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'poundsToKg',
  standalone: true
})
export class PoundsToKgPipe implements PipeTransform {
  transform(value: number | null | undefined): string | null {
    if (value == null) return null;
    return (value * 0.45359237).toFixed(1);
  }
}