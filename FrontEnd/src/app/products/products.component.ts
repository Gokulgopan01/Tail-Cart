import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Product {
  id: number;
  model: string;
  product_info: string;
  price: number;
  breed: string;
  quantity: number;
  image: string;
  reviews: string;
}

interface Filters {
  categories: {
    foodToppers: boolean;
    milkReplacers: boolean;
    cannedFood: boolean;
    vetDiets: boolean;
  };
  priceRange: number;
}

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css']
})
export class ProductsComponent implements OnInit {
  products: Product[] = [];
  filteredProducts: Product[] = [];
  paginatedProducts: Product[] = [];
  selectedProduct: Product | null = null;
  
  // Pagination
  currentPage: number = 1;
  productsPerPage: number = 12;
  totalPages: number = 1;
  
  // Filters
  filters: Filters = {
    categories: {
      foodToppers: false,
      milkReplacers: false,
      cannedFood: false,
      vetDiets: false
    },
    priceRange: 500
  };

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.fetchProducts();
  }

  fetchProducts() {
    this.http.get<Product[]>('http://127.0.0.1:8000/api/admin/products/')
      .subscribe({
        next: (products) => {
          this.products = products;
          this.applyFilters();
        },
        error: (error) => {
          console.error('Error fetching products:', error);
        }
      });
  }

  applyFilters() {
    this.filteredProducts = this.products.filter(product => {
      // Add your filter logic here based on this.filters
      // For now, we'll just return all products
      return true;
    });
    
    this.updatePagination();
  }

  updatePagination() {
    this.totalPages = Math.ceil(this.filteredProducts.length / this.productsPerPage);
    this.currentPage = Math.min(this.currentPage, this.totalPages);
    
    const startIndex = (this.currentPage - 1) * this.productsPerPage;
    const endIndex = startIndex + this.productsPerPage;
    this.paginatedProducts = this.filteredProducts.slice(startIndex, endIndex);
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.updatePagination();
    }
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.updatePagination();
    }
  }

  openProductModal(product: Product) {
    this.selectedProduct = product;
  }

  closeModal() {
    this.selectedProduct = null;
  }

  addToCart(product: Product) {
  const userId = localStorage.getItem('user_id');
  if (!userId) {
    alert('Please log in first.');
    return;
  }

  // Ask user to select pet id (if user has multiple pets)
  const petId = prompt('Enter your pet ID:');
  if (!petId) {
    alert('Pet ID is required.');
    return;
  }

  const quantity = prompt ('Enter the quantity:', '1');
  if (!quantity || isNaN(Number(quantity)) || Number(quantity) <= 0) {
    alert('Please enter a valid quantity.');
    return;
  }

  const payload = {
    owner: userId,
    pet: petId,
    product: product.id,
    quantity: quantity,
  };

  this.http.post('http://127.0.0.1:8000/api/user/cart/', payload)
    .subscribe({
      next: (res: any) => {
        console.log('Added to cart successfully:', res);
        alert(`${product.model} added to your cart!`);
        this.closeModal();
      },
      error: (error) => {
        console.error('Error adding to cart:', error);
        alert('Failed to add item to cart. Please try again.');
      }
    });
}
}