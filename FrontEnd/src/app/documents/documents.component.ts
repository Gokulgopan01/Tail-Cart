import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';


interface Document {
  document_id: number;
  user: number;
  pet: number;
  document_title: string;
  document_file: string;
  upload_date: string;
}


@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './documents.component.html',
  styleUrl: './documents.component.css'
})
export class DocumentsComponent implements OnInit  {
  documents: Document[] = [];
  uploadForm: FormGroup;
  selectedFile: File | null = null;
  isUploading = false;
  private apiUrl = 'http://127.0.0.1:8000/api/user/documents/';
  private userId: string = '';


  constructor(
    private fb: FormBuilder,
    private http: HttpClient
  ) {
    this.uploadForm = this.fb.group({
      document_title: ['', [Validators.required, Validators.minLength(1)]],
      pet: ['', [Validators.required, Validators.min(1)]],
      document_file: [null, [Validators.required]],
      
    });
  }

  ngOnInit(): void {
    this.userId = localStorage.getItem('user_id') || '';
    if (this.userId) {
      this.loadDocuments();
    } else {
      console.error('User ID not found in localStorage');
      alert('Please log in to access documents.');
    }
  }

  loadDocuments(): void {
    this.http.get<Document[]>(`${this.apiUrl}?user_id=${this.userId}`)
      .subscribe({
        next: (docs) => {
          this.documents = docs;
        },
        error: (error) => {
          console.error('Error loading documents:', error);
          alert('Error loading documents. Please try again.');
        }
      });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Check file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        alert('File size must be less than 10MB');
        return;
      }
      
      this.selectedFile = file;
      this.uploadForm.patchValue({
        document_file: file
      });
    }
  }

  onSubmit(): void {
    if (this.uploadForm.valid && this.selectedFile) {
      this.isUploading = true;
      
      const formData = new FormData();
      formData.append('user', this.userId.toString());
      formData.append('pet', this.uploadForm.get('pet')?.value);
      formData.append('document_title', this.uploadForm.get('document_title')?.value);
      formData.append('document_file', this.selectedFile);

      this.http.post(this.apiUrl, formData)
        .subscribe({
          next: (response: any) => {
            this.isUploading = false;
            this.uploadForm.reset();
            this.selectedFile = null;
            this.loadDocuments(); // Reload documents list
            alert('Document uploaded successfully!');
          },
          error: (error) => {
            this.isUploading = false;
            console.error('Error uploading document:', error);
            alert('Error uploading document. Please try again.');
          }
        });
    } else {
      // Mark all fields as touched to show validation errors
      Object.keys(this.uploadForm.controls).forEach(key => {
        this.uploadForm.get(key)?.markAsTouched();
      });
    }
  }

  downloadDocument(doc: Document): void {
    // Create a full URL for the document file
    const fileUrl = `http://127.0.0.1:8000${doc.document_file}`;
    
    // Create a temporary link to trigger download
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = doc.document_title;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  deleteDocument(documentId: number): void {
    if (confirm('Are you sure you want to delete this document?')) {
      this.http.delete(`${this.apiUrl}/${documentId}/`)
        .subscribe({
          next: () => {
            this.documents = this.documents.filter(doc => doc.document_id !== documentId);
            alert('Document deleted successfully!');
          },
          error: (error) => {
            console.error('Error deleting document:', error);
            alert('Error deleting document. Please try again.');
          }
        });
    }
  }

  getTotalSize(): string {
    // This is a placeholder - in a real app, you'd calculate actual file sizes
    const totalSize = this.documents.length * 0.5; // Placeholder calculation
    return totalSize < 1 ? `${(totalSize * 1024).toFixed(0)} KB` : `${totalSize.toFixed(1)} MB`;
  }

  // Helper method to check if user is logged in
  isLoggedIn(): boolean {
    return this.userId !== null;
  }
}