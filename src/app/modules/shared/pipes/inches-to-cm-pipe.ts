import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'inchesToCm',
  standalone: true
})
export class InchesToCmPipe implements PipeTransform {
  transform(value: number | null | undefined): string | null {
    if (value == null) return null;
    return (value * 2.54).toFixed(0);
  }
}