from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_POST
from django.contrib import messages
from django.db import transaction
from .models import Medicine, MedicineCategory, MedicineOrder
from decimal import Decimal
import uuid

def medicine_list_view(request):
    category_id = request.GET.get('category')
    search_query = request.GET.get('q', '').strip()

    medicines = Medicine.objects.all()
    selected_category = None
    if category_id:
        try:
            selected_category = int(category_id)
            medicines = medicines.filter(category_id=selected_category)
        except (TypeError, ValueError):
            selected_category = None
    if search_query:
        medicines = medicines.filter(name__icontains=search_query) | medicines.filter(composition__icontains=search_query)

    categories = MedicineCategory.objects.all()

    # Get cart item count from session
    cart = request.session.get('cart', {})
    cart_count = sum(cart.values())

    return render(request, 'pharmacy/medicine_list.html', {
        'medicines': medicines,
        'categories': categories,
        'selected_category': selected_category,
        'search_query': search_query,
        'cart_count': cart_count,
    })


def add_to_cart_view(request, medicine_id):
    medicine = get_object_or_404(Medicine, pk=medicine_id)
    if medicine.stock_quantity <= 0:
        messages.error(request, f"'{medicine.name}' is currently out of stock.")
        return redirect(request.META.get('HTTP_REFERER', 'medicine_list'))

    cart = request.session.get('cart', {})
    str_id = str(medicine_id)
    current_qty = cart.get(str_id, 0)
    if current_qty + 1 > medicine.stock_quantity:
        messages.warning(request, f"Only {medicine.stock_quantity} unit(s) of '{medicine.name}' available in stock.")
        return redirect(request.META.get('HTTP_REFERER', 'medicine_list'))

    cart[str_id] = current_qty + 1
    request.session['cart'] = cart
    messages.success(request, f"Added '{medicine.name}' to your pharmacy cart.")
    return redirect(request.META.get('HTTP_REFERER', 'medicine_list'))


@require_POST
def update_cart_view(request, medicine_id):
    medicine = get_object_or_404(Medicine, pk=medicine_id)
    cart = request.session.get('cart', {})
    str_id = str(medicine_id)
    action = request.POST.get('action')

    if str_id in cart:
        if action == 'inc':
            if cart[str_id] + 1 <= medicine.stock_quantity:
                cart[str_id] += 1
            else:
                messages.warning(request, f"Maximum available stock ({medicine.stock_quantity}) reached for '{medicine.name}'.")
        elif action == 'dec':
            if cart[str_id] > 1:
                cart[str_id] -= 1
            else:
                del cart[str_id]
        request.session['cart'] = cart
    return redirect('cart_view')


def remove_from_cart_view(request, medicine_id):
    cart = request.session.get('cart', {})
    str_id = str(medicine_id)
    if str_id in cart:
        del cart[str_id]
        request.session['cart'] = cart
        messages.info(request, "Item removed from cart.")
    return redirect('cart_view')


def cart_view(request):
    cart = request.session.get('cart', {})
    items = []
    total = Decimal('0.00')

    for med_id, qty in cart.items():
        try:
            med = Medicine.objects.get(pk=int(med_id))
            subtotal = med.price * qty
            total += subtotal
            items.append({
                'medicine': med,
                'quantity': qty,
                'subtotal': subtotal
            })
        except Medicine.DoesNotExist:
            continue

    return render(request, 'pharmacy/cart.html', {
        'items': items,
        'total': total,
        'is_empty': len(items) == 0,
    })


@login_required
def checkout_view(request):
    cart = request.session.get('cart', {})
    if not cart:
        messages.warning(request, "Your cart is currently empty.")
        return redirect('medicine_list')

    items = []
    total = Decimal('0.00')
    snapshot_items = []

    for med_id, qty in cart.items():
        try:
            med = Medicine.objects.get(pk=int(med_id))
            subtotal = med.price * qty
            total += subtotal
            items.append({'medicine': med, 'quantity': qty, 'subtotal': subtotal})
            snapshot_items.append({
                'id': med.id,
                'name': med.name,
                'dosage_form': med.dosage_form,
                'price': float(med.price),
                'quantity': qty,
                'subtotal': float(subtotal)
            })
        except Medicine.DoesNotExist:
            continue

    if request.method == 'POST':
        address = request.POST.get('delivery_address', '').strip()
        phone = request.POST.get('contact_phone', '').strip()

        if not address or not phone:
            messages.error(request, "Please provide complete delivery address and contact phone number.")
        elif not items:
            messages.error(request, "None of the selected medicines are currently available.")
            return redirect('medicine_list')
        else:
            with transaction.atomic():
                # Re-verify stock and decrement atomically
                for item in items:
                    med_locked = Medicine.objects.select_for_update().get(pk=item['medicine'].pk)
                    if med_locked.stock_quantity < item['quantity']:
                        messages.error(
                            request,
                            f"Insufficient stock for '{med_locked.name}'. Available: {med_locked.stock_quantity}."
                        )
                        return redirect('cart_view')
                    med_locked.stock_quantity -= item['quantity']
                    med_locked.save(update_fields=['stock_quantity'])

                order_num = f"HC-MED-{uuid.uuid4().hex[:8].upper()}"
                order = MedicineOrder.objects.create(
                    patient=request.user,
                    order_number=order_num,
                    items_json=snapshot_items,
                    total_amount=total,
                    delivery_address=address,
                    contact_phone=phone,
                    delivery_status='PLACED',
                    tracking_number=f"TRK-PUNE-{uuid.uuid4().hex[:6].upper()}"
                )
            # Clear cart
            request.session['cart'] = {}
            messages.success(request, f"Prescription Medicine Order #{order.order_number} confirmed! Cold-chain tracking initialized.")
            return redirect('order_detail', pk=order.id)

    profile_address = getattr(request.user, 'profile', None)
    default_address = profile_address.address if profile_address else ''
    default_phone = request.user.phone or ''

    return render(request, 'pharmacy/checkout.html', {
        'items': items,
        'total': total,
        'default_address': default_address,
        'default_phone': default_phone,
    })


@login_required
def my_orders_view(request):
    orders = MedicineOrder.objects.filter(patient=request.user).order_by('-created_at')
    return render(request, 'pharmacy/order_history.html', {'orders': orders})


@login_required
def order_detail_view(request, pk):
    order = get_object_or_404(MedicineOrder, pk=pk)
    if not (order.patient == request.user or request.user.role == 'ADMIN' or request.user.is_superuser):
        messages.error(request, "Unauthorized access.")
        return redirect('dashboard')

    return render(request, 'pharmacy/order_detail.html', {'order': order})


@login_required
@require_POST
def cancel_order_view(request, pk):
    order = get_object_or_404(MedicineOrder, pk=pk)
    if not (order.patient == request.user or request.user.role == 'ADMIN' or request.user.is_superuser):
        messages.error(request, "Unauthorized access.")
        return redirect('dashboard')

    if order.delivery_status != 'PLACED':
        messages.warning(request, "Only orders in 'Order Placed' stage can be cancelled.")
        return redirect('order_detail', pk=pk)

    with transaction.atomic():
        for item in order.items_json or []:
            med_id = item.get('id')
            qty = int(item.get('quantity', 0))
            if med_id and qty > 0:
                med = Medicine.objects.select_for_update().filter(pk=med_id).first()
                if med:
                    med.stock_quantity += qty
                    med.save(update_fields=['stock_quantity'])
        order.delivery_status = 'CANCELLED'
        order.save(update_fields=['delivery_status', 'updated_at'])

    messages.info(request, f"Order #{order.order_number} cancelled and inventory stock restored.")
    return redirect('order_detail', pk=pk)
