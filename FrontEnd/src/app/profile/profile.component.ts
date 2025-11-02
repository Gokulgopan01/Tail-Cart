import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

export interface UserProfile {
  user_id?: string;
  owner_name: string;
  owner_address: string;
  owner_phone: string;
  owner_city: string;
  owner_state: string;
  pets?: any[];
  
}

export interface ProfileResponse {
  message: string;
  profile_id?: number;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
  profile: UserProfile = {
    owner_name: '',
    owner_address: '',
    owner_phone: '',
    owner_city: '',
    owner_state: ''
  };

  isEditMode = false;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  hasProfile = false;
  userId: string | null = '';
  pets: any[] = [];
  loadingPets = false;
  isPetFormVisible = false;
  editingPet = false;
  currentPet = { pet_id: null, pet_name: '', species: '', breed: '' };

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {
    this.userId = localStorage.getItem('user_id');
    if (!this.userId) {
      this.router.navigate(['/auth']);
      return;
    }
    this.loadProfile();
    this.loadPets();

  }
  deletePet (pet: any):void {

  }

  loadProfile(): void {
    this.isLoading = true;
    this.http.get<UserProfile>(`http://127.0.0.1:8000/api/user/profile/?user_id=${this.userId}`)
      .subscribe({
        next: (response) => {
          this.isLoading = false;
          if (response.owner_name) {
            this.profile = response;
            this.hasProfile = true;
          } else {
            this.isEditMode = true;
            this.hasProfile = false;
          }
        },
        error: (error) => {
          this.isLoading = false;
          if (error.status === 404) {
            // Profile doesn't exist yet
            this.isEditMode = true;
            this.hasProfile = false;
          } else {
            this.errorMessage = 'Failed to load profile. Please try again.';
            setTimeout(() => {
              this.errorMessage = '';
            }, 5000);
          }
        }
      });
  }

  toggleEditMode(): void {
    this.isEditMode = !this.isEditMode;
    this.errorMessage = '';
    this.successMessage = '';
    
    if (this.isEditMode && this.hasProfile) {
      // Reload profile data when entering edit mode
      this.loadProfile();
    }
  }

  onSubmit(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const profileData = {
      ...this.profile,
      user_id: this.userId
    };

    if (this.hasProfile) {
      // Update existing profile
      this.http.patch<ProfileResponse>('http://127.0.0.1:8000/api/user/profile/', profileData)
        .subscribe({
          next: (response) => {
            this.isLoading = false;
            this.successMessage = response.message || 'Profile updated successfully!';
            this.isEditMode = false;
            setTimeout(() => {
              this.successMessage = '';
            }, 5000);
            this.loadProfile(); // Reload to get updated data
          },
          error: (error) => {
            this.isLoading = false;
            this.errorMessage = error.error?.message || 'Failed to update profile. Please try again.';
            setTimeout(() => {
              this.errorMessage = '';
            }, 5000);
          }
        });
    } else {
      // Create new profile  
      this.http.post<ProfileResponse>('http://127.0.0.1:8000/api/user/profile/', profileData)
        .subscribe({
          next: (response) => {
            this.isLoading = false;
            this.successMessage = response.message || 'Profile created successfully!';
            this.hasProfile = true;
            this.isEditMode = false;
            setTimeout(() => {
              this.successMessage = '';
            }, 5000);
            this.loadProfile(); // Reload to get the new profile
          },
          error: (error) => {
            this.isLoading = false;
            this.errorMessage = error.error?.message || 'Failed to create profile. Please try again.';
            setTimeout(() => {
              this.errorMessage = '';
            }, 5000);
          }
        });
    }
  }

  cancelEdit(): void {
    if (this.hasProfile) {
      this.isEditMode = false;
      this.errorMessage = '';
      this.successMessage = '';
      this.loadProfile(); // Reload original data
    } else {
      this.router.navigate(['/home']);
    }
  }
  loadPets(): void {
    if (!this.userId) return;
    this.loadingPets = true;
    this.http.get<any[]>(`http://127.0.0.1:8000/api/user/pets/?user_id=${this.userId}`)
      .subscribe({
        next: (response) => {
          this.pets = response;
          this.loadingPets = false;
        },
        error: () => {
          this.pets = [];
          this.loadingPets = false;
        }
      });
  }

  startAddPet(): void {
  this.isPetFormVisible = true;
  this.editingPet = false;
  this.currentPet = { pet_id: null, pet_name: '', species: '', breed: '' };
  }

  editPet(pet: any): void {
    this.isPetFormVisible = true;
    this.editingPet = true;
    this.currentPet = { ...pet };
  }

  cancelPetForm(): void {
  this.isPetFormVisible = false;
  this.currentPet = { pet_id: null, pet_name: '', species: '', breed: '' };
  }

  savePet(): void {
    const payload = {
      ...this.currentPet,
      owner: this.userId
    };

    this.loadingPets = true;

    if (this.editingPet) {
      // Update existing pet
      this.http.put('http://127.0.0.1:8000/api/user/pets/', {
        ...payload,
        pet_id: this.currentPet.pet_id,
        user_id: this.userId
      }).subscribe({
        next: () => {
          this.loadingPets = false;
          this.isPetFormVisible = false;
          this.loadPets();
        },
        error: () => {
          this.loadingPets = false;
          alert('Failed to update pet');
        }
      });
    } else {
      // Add new pet
      this.http.post('http://127.0.0.1:8000/api/user/pets/', payload)
        .subscribe({
          next: () => {
            this.loadingPets = false;
            this.isPetFormVisible = false;
            this.loadPets();
          },
          error: () => {
            this.loadingPets = false;
            alert('Failed to add pet');
          }
        });
    }
  }

}