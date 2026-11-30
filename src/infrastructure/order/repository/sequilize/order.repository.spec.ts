import { Sequelize } from "sequelize-typescript";
import Order from "../../../../domain/checkout/entity/order";
import OrderItem from "../../../../domain/checkout/entity/order_item";
import Customer from "../../../../domain/customer/entity/customer";
import Address from "../../../../domain/customer/value-object/address";
import Product from "../../../../domain/product/entity/product";
import CustomerModel from "../../../customer/repository/sequelize/customer.model";
import CustomerRepository from "../../../customer/repository/sequelize/customer.repository";
import ProductModel from "../../../product/repository/sequelize/product.model";
import ProductRepository from "../../../product/repository/sequelize/product.repository";
import OrderItemModel from "./order-item.model";
import OrderModel from "./order.model";
import OrderRepository from "./order.repository";

describe("Order repository test", () => {
  let sequelize: Sequelize;

  beforeEach(async () => {
    sequelize = new Sequelize({
      dialect: "sqlite",
      storage: ":memory:",
      logging: false,
      sync: { force: true },
    });

    await sequelize.addModels([
      CustomerModel,
      OrderModel,
      OrderItemModel,
      ProductModel,
    ]);
    await sequelize.sync();
  });

  afterEach(async () => {
    await sequelize.close();
  });

  async function createCustomer(id: string): Promise<Customer> {
    const customerRepository = new CustomerRepository();
    const customer = new Customer(id, `Customer ${id}`);
    const address = new Address("Street 1", 1, "Zipcode 1", "City 1");
    customer.changeAddress(address);
    await customerRepository.create(customer);
    return customer;
  }

  async function createProduct(
    id: string,
    name: string,
    price: number
  ): Promise<Product> {
    const productRepository = new ProductRepository();
    const product = new Product(id, name, price);
    await productRepository.create(product);
    return product;
  }

  it("should create a new order", async () => {
    const customerRepository = new CustomerRepository();
    const customer = new Customer("123", "Customer 1");
    const address = new Address("Street 1", 1, "Zipcode 1", "City 1");
    customer.changeAddress(address);
    await customerRepository.create(customer);

    const productRepository = new ProductRepository();
    const product = new Product("123", "Product 1", 10);
    await productRepository.create(product);

    const orderItem = new OrderItem(
      "1",
      product.name,
      product.price,
      product.id,
      2
    );

    const order = new Order("123", "123", [orderItem]);

    const orderRepository = new OrderRepository();
    await orderRepository.create(order);

    const orderModel = await OrderModel.findOne({
      where: { id: order.id },
      include: ["items"],
    });

    expect(orderModel.toJSON()).toStrictEqual({
      id: "123",
      customer_id: "123",
      total: order.total(),
      items: [
        {
          id: orderItem.id,
          name: orderItem.name,
          price: orderItem.price,
          quantity: orderItem.quantity,
          order_id: "123",
          product_id: "123",
        },
      ],
    });
  });

  it("should update an order adding a new item", async () => {
    const customer = await createCustomer("123");
    const product1 = await createProduct("p1", "Product 1", 10);
    const product2 = await createProduct("p2", "Product 2", 25);

    const orderItem1 = new OrderItem(
      "i1",
      product1.name,
      product1.price,
      product1.id,
      2
    );
    const order = new Order("o1", customer.id, [orderItem1]);

    const orderRepository = new OrderRepository();
    await orderRepository.create(order);

    const orderItem2 = new OrderItem(
      "i2",
      product2.name,
      product2.price,
      product2.id,
      3
    );
    order.addItem(orderItem2);
    await orderRepository.update(order);

    const orderModel = await OrderModel.findOne({
      where: { id: order.id },
      include: ["items"],
      order: [["items", "id", "ASC"]],
    });

    expect(order.total()).toBe(95);
    expect(orderModel.toJSON()).toStrictEqual({
      id: "o1",
      customer_id: "123",
      total: 95,
      items: [
        {
          id: "i1",
          name: "Product 1",
          price: 10,
          quantity: 2,
          order_id: "o1",
          product_id: "p1",
        },
        {
          id: "i2",
          name: "Product 2",
          price: 25,
          quantity: 3,
          order_id: "o1",
          product_id: "p2",
        },
      ],
    });
  });

  it("should update an order replacing its items", async () => {
    const customer = await createCustomer("123");
    const product1 = await createProduct("p1", "Product 1", 10);
    const product2 = await createProduct("p2", "Product 2", 25);

    const orderRepository = new OrderRepository();
    await orderRepository.create(
      new Order("o1", customer.id, [
        new OrderItem("i1", product1.name, product1.price, product1.id, 2),
      ])
    );

    const updatedOrder = new Order("o1", customer.id, [
      new OrderItem("i2", product2.name, product2.price, product2.id, 1),
    ]);
    await orderRepository.update(updatedOrder);

    const orderModel = await OrderModel.findOne({
      where: { id: "o1" },
      include: ["items"],
    });

    expect(orderModel.toJSON()).toStrictEqual({
      id: "o1",
      customer_id: "123",
      total: 25,
      items: [
        {
          id: "i2",
          name: "Product 2",
          price: 25,
          quantity: 1,
          order_id: "o1",
          product_id: "p2",
        },
      ],
    });
    expect(await OrderItemModel.count()).toBe(1);
  });

  it("should find an order", async () => {
    const customer = await createCustomer("123");
    const product1 = await createProduct("p1", "Product 1", 10);
    const product2 = await createProduct("p2", "Product 2", 25);

    const order = new Order("o1", customer.id, [
      new OrderItem("i1", product1.name, product1.price, product1.id, 2),
      new OrderItem("i2", product2.name, product2.price, product2.id, 1),
    ]);

    const orderRepository = new OrderRepository();
    await orderRepository.create(order);

    const foundOrder = await orderRepository.find("o1");

    expect(foundOrder).toBeInstanceOf(Order);
    expect(foundOrder).toStrictEqual(order);
    expect(foundOrder.total()).toBe(45);
  });

  it("should throw an error when order is not found", async () => {
    const orderRepository = new OrderRepository();

    await expect(orderRepository.find("not-found")).rejects.toThrow(
      "Order not found"
    );
  });

  it("should find all orders", async () => {
    const customer = await createCustomer("123");
    const product1 = await createProduct("p1", "Product 1", 10);
    const product2 = await createProduct("p2", "Product 2", 25);

    const order1 = new Order("o1", customer.id, [
      new OrderItem("i1", product1.name, product1.price, product1.id, 2),
    ]);
    const order2 = new Order("o2", customer.id, [
      new OrderItem("i2", product2.name, product2.price, product2.id, 1),
      new OrderItem("i3", product1.name, product1.price, product1.id, 4),
    ]);

    const orderRepository = new OrderRepository();
    await orderRepository.create(order1);
    await orderRepository.create(order2);

    const orders = await orderRepository.findAll();

    expect(orders).toHaveLength(2);
    expect(orders).toContainEqual(order1);
    expect(orders).toContainEqual(order2);
  });

  it("should return an empty list when there are no orders", async () => {
    const orderRepository = new OrderRepository();

    const orders = await orderRepository.findAll();

    expect(orders).toEqual([]);
  });
});
