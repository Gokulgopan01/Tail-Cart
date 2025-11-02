import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

interface CartItem {
  cart_id: number;
  product_name: string;
  pet_name: string;
  quantity: number;
  product_price: number;  // Use the actual field name from API
  status: string;
  product_image?: string; // Use the actual field name from API
  created_at: string;
  updated_at: string;
  owner: number;
  pet: number;
  product: number;
}

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css']
})
export class CartComponent implements OnInit {
  cartItems: CartItem[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';
  totalAmount = 0;
  userId: string | null = '';

  // Tax rate (18% GST)
  private readonly TAX_RATE = 0.18;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.userId = localStorage.getItem('user_id');
    if (!this.userId) {
      this.errorMessage = 'Please log in to view your cart.';
      return;
    }
    this.loadCart();
  }

  loadCart(): void {
  this.loading = true;
    this.http.get<CartItem[]>(`http://127.0.0.1:8000/api/user/cart/?user_id=${this.userId}`)
      .subscribe({
        next: (res) => {
          // No mapping needed since interface now matches API response
          this.cartItems = res;
          
          // If you need to modify image URLs, do it separately
          this.cartItems.forEach(item => {
            if (item.product_image && !item.product_image.startsWith('http')) {
              item.product_image = 'http://127.0.0.1:8000' + item.product_image;
            }
          });
          
          this.loading = false;
          this.calculateTotal();
        },
        error: () => {
          this.loading = false;
          this.errorMessage = 'Failed to load cart items.';
        }
      });
  }

  // Update quantity method
  updateQuantity(item: CartItem, newQuantity: number): void {
    if (newQuantity < 1) {
      this.removeItem(item);
      return;
    }

    if (newQuantity > 10) {
      this.errorMessage = 'Maximum quantity per item is 10.';
      return;
    }

    const oldQuantity = item.quantity;
    item.quantity = newQuantity;

    this.http.put(`http://127.0.0.1:8000/api/cart/${item.cart_id}/`, {
      quantity: newQuantity
    }).subscribe({
      next: () => {
        this.calculateTotal();
        this.successMessage = `Updated ${item.product_name} quantity to ${newQuantity}`;
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (error) => {
        item.quantity = oldQuantity; // Revert on error
        this.errorMessage = 'Failed to update quantity. Please try again.';
        console.error('Update quantity error:', error);
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }

  // Calculate subtotal (sum of all items without tax)
  getSubtotal(): number {
  return this.cartItems.reduce((sum, item) => sum + (item.product_price * item.quantity), 0);
}

  // Calculate tax amount
  getTax(): number {
    const subtotal = this.getSubtotal();
    return Math.round(subtotal * this.TAX_RATE);
  }

  // Calculate total amount (subtotal + tax)
  calculateTotal(): void {
    const subtotal = this.getSubtotal();
    const tax = this.getTax();
    this.totalAmount = subtotal + tax;
  }

  // Get total number of items in cart
  getTotalItems(): number {
    return this.cartItems.reduce((total, item) => total + item.quantity, 0);
  }

  removeItem(item: CartItem): void {
    if (!confirm(`Remove ${item.product_name} from cart?`)) return;
    
    this.http.delete(`http://127.0.0.1:8000/api/cart/${item.cart_id}/`)
      .subscribe({
        next: () => {
          this.cartItems = this.cartItems.filter(i => i.cart_id !== item.cart_id);
          this.calculateTotal();
          this.successMessage = `${item.product_name} removed from cart.`;
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.errorMessage = 'Failed to remove item. Please try again.';
          console.error('Remove item error:', error);
          setTimeout(() => this.errorMessage = '', 3000);
        }
      });
  }

  checkout(): void {
    if (this.cartItems.length === 0) {
      this.errorMessage = 'Your cart is empty!';
      setTimeout(() => this.errorMessage = '', 3000);
      return;
    }

    // Validate all items are available
    const unavailableItems = this.cartItems.filter(item => item.status !== 'available' && item.status !== 'pending');
    if (unavailableItems.length > 0) {
      this.errorMessage = 'Some items in your cart are currently unavailable.';
      setTimeout(() => this.errorMessage = '', 3000);
      return;
    }

    this.loading = true;
    this.http.post(`http://127.0.0.1:8000/api/checkout/`, { 
      user_id: this.userId,
      items: this.cartItems,
      total_amount: this.totalAmount
    }).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.successMessage = res.message || `Order placed successfully! Total: ₹${this.totalAmount}`;
        this.cartItems = [];
        this.totalAmount = 0;
        
        // Clear success message after 5 seconds
        setTimeout(() => this.successMessage = '', 5000);
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = 'Checkout failed. Please try again.';
        console.error('Checkout error:', error);
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }

  // Utility method to format currency
  formatCurrency(amount: number): string {
    return `₹${amount.toLocaleString('en-IN')}`;
  }

  // Clear all messages
  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }
}