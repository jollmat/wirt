
import { Injectable } from '@angular/core';
import Swal, { SweetAlertIcon } from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class SwalService {

  confirm(
    title: string = 'Are you sure?',
    text: string = 'This action cannot be undone.',
    confirmButtonText: string = 'Yes',
    cancelButtonText: string = 'Cancel',
    icon: SweetAlertIcon = 'warning'
  ): Promise<boolean> {

    return Swal.fire({
      title,
      text,
      icon,
      showCancelButton: true,
      confirmButtonText,
      cancelButtonText,
      reverseButtons: true,
      focusCancel: true,
      customClass: {
        confirmButton: 'btn btn-sm btn-danger mx-2',
        cancelButton: 'btn btn-sm btn-secondary mx-2'
      }
    }).then(result => result.isConfirmed);
  }

  success(title: string, text: string = ''): void {
    Swal.fire({
      title,
      text,
      icon: 'success',
      confirmButtonText: 'OK'
    });
  }

  error(title: string, text: string = ''): void {
    Swal.fire({
      title,
      text,
      icon: 'error',
      confirmButtonText: 'OK'
    });
  }

  loading(title: string = 'Please wait...'): void {
    Swal.fire({
      title,
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => Swal.showLoading()
    });
  }

  close(): void {
    Swal.close();
  }
}
